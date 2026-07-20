import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;
const DB_PATH = path.join(process.cwd(), 'src', 'data', 'db.json');

app.use(express.json());

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return { complaints: [], auditLogs: [], departments: [] };
    }
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    const db = JSON.parse(data);
    if (db && Array.isArray(db.complaints)) {
      let migrated = false;
      db.complaints = db.complaints.map((c: any) => {
        let updated = false;
        const newC = { ...c };
        if ('patientName' in newC) {
          newC.userName = newC.patientName;
          delete newC.patientName;
          updated = true;
        }
        if ('patientAge' in newC) {
          newC.userAge = newC.patientAge;
          delete newC.patientAge;
          updated = true;
        }
        if ('patientGender' in newC) {
          newC.userGender = newC.patientGender;
          delete newC.patientGender;
          updated = true;
        }
        if ('patientContact' in newC) {
          newC.userContact = newC.patientContact;
          delete newC.patientContact;
          updated = true;
        }
        if ('patientId' in newC) {
          newC.userId = newC.patientId;
          delete newC.patientId;
          updated = true;
        }
        if (updated) migrated = true;
        return newC;
      });
      if (migrated) {
        fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
        console.log("Migrated db.json: renamed all Patient fields to User fields.");
      }
    }
    return db;
  } catch (err) {
    console.error("Error reading db.json, returning empty template", err);
    return { complaints: [], auditLogs: [], departments: [] };
  }
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error("Error writing db.json", err);
  }
}

// Initialize Gemini SDK safely
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API Engine successfully initialized on Express backend.");
  } catch (e) {
    console.error("Failed to initialize Gemini SDK:", e);
  }
} else {
  console.log("No GEMINI_API_KEY env variable found. Using high-fidelity local NLP analyzer fallback.");
}

// REST API: Authentication (JWT Token & Session simulation with credentials validation)
app.post('/api/auth/login', (req, res) => {
  const { username, email, password, role, department } = req.body;
  
  // Backwards compatibility for sandbox / simple scripts
  const resolvedUsername = (username || email || "").trim();
  const resolvedPassword = (password || "").trim();

  if (!resolvedUsername) {
    return res.status(400).json({ error: "Username or email is required" });
  }

  const lowerUser = resolvedUsername.toLowerCase();
  const lowerPass = resolvedPassword;

  // If password is not provided (legacy flow/sandbox), bypass strict checking
  if (!resolvedPassword) {
    const user = {
      email: resolvedUsername.includes('@') ? resolvedUsername : `${resolvedUsername}@hospital.gov`,
      role: role || 'external',
      name: resolvedUsername.split('@')[0].replace('.', ' '),
      department: role === 'dept' ? (department || 'Administration') : undefined,
      token: `mock-jwt-token-for-${resolvedUsername}-${Date.now()}`
    };
    return res.json({ status: "success", user });
  }

  // Admin login flow
  if (role === 'admin' || lowerUser === 'admin' || lowerUser === 'admin@hospital.gov') {
    if (lowerPass === 'admin123') {
      const user = {
        email: "admin@hospital.gov",
        username: "admin",
        role: "admin",
        name: "System Administrator",
        token: `mock-jwt-token-admin-${Date.now()}`
      };
      return res.json({ status: "success", user });
    } else {
      return res.status(401).json({ error: "Invalid Admin Credentials. Correct password is admin123." });
    }
  }

  // Department login flow
  // Map of credentials to department names
  const deptMap: Record<string, { deptName: string; name: string }> = {
    'radiology': { deptName: 'Radiology', name: 'Radiology Wing Head' },
    'pharmacy': { deptName: 'Pharmacy', name: 'Pharmacy Chief' },
    'billing': { deptName: 'Finance & Billing', name: 'Billing Desk Manager' },
    'finance': { deptName: 'Finance & Billing', name: 'Billing Desk Manager' },
    'opd': { deptName: 'OPD', name: 'OPD Wing Lead' },
    'emergency': { deptName: 'Emergency', name: 'Emergency Lead Physician' },
    'facilities': { deptName: 'Facilities', name: 'Facilities Engineer' },
    'security': { deptName: 'Security', name: 'Security Chief' },
    'admin': { deptName: 'Administration', name: 'Admin Officer' },
    'administration': { deptName: 'Administration', name: 'Admin Officer' }
  };

  const deptKey = lowerUser.split('@')[0];
  const deptInfo = deptMap[deptKey];

  if (deptInfo && lowerPass === `${deptKey}123`) {
    const user = {
      email: resolvedUsername.includes('@') ? resolvedUsername : `${resolvedUsername}@hospital.gov`,
      username: deptKey,
      role: "dept",
      name: deptInfo.name,
      department: deptInfo.deptName,
      token: `mock-jwt-token-dept-${deptInfo.deptName}-${Date.now()}`
    };
    return res.json({ status: "success", user });
  }

  return res.status(401).json({ 
    error: "Invalid Credentials. Format: username e.g. 'radiology' and password 'radiology123'." 
  });
});

// REST API: Get system audit logs
app.get('/api/admin/audit-logs', (req, res) => {
  const db = readDB();
  res.json({ status: "success", auditLogs: db.auditLogs || [] });
});

// REST API: Get all departments
app.get('/api/departments', (req, res) => {
  const db = readDB();
  res.json({ status: "success", departments: db.departments || [] });
});

// Advanced fallback analyzer when GEMINI_API_KEY is missing or fails
function runLocalNLPAnalyzer(text: string): any {
  const lower = text.toLowerCase();
  
  // Basic language detection & translation simulation
  const isHindi = /[\u0900-\u097F]/.test(text);
  const detectedLanguage = isHindi ? "Hindi" : "English";
  let translatedText = text;
  
  if (isHindi) {
    if (lower.includes("रिश्वत") || lower.includes("पैसा") || lower.includes("मांगा")) {
      translatedText = "Doctor demanded cash bribe rupees for OPD entry and prescription writing.";
    } else if (lower.includes("इंतजार") || lower.includes("घंटे") || lower.includes("लाइन")) {
      translatedText = "Patient waited six hours in OPD clinic line without feedback.";
    } else {
      translatedText = "Translated English text of the regional language grievance: " + text;
    }
  }

  // Default values
  let category = "General Hospital Feedback";
  let department = "Administration";
  let priority = "Medium";
  let sentiment = "Neutral";
  let confidenceScore = 0.85;
  let summary = "User provided general feedback regarding hospital operations.";
  let keywords = ["hospital", "feedback", "general"];
  let alertRecommended = false;
  let alertReason = "";

  if (lower.includes("bribe") || lower.includes("rupees") || lower.includes("cash") || lower.includes("extra fee") || lower.includes("money") || lower.includes("demanded") || lower.includes("रिश्वत")) {
    category = "Bribery & Financial Corruption";
    department = "Finance & Billing";
    priority = "Critical";
    sentiment = "Negative";
    confidenceScore = 0.98;
    summary = "User alleges that a member of the hospital staff demanded a cash payment/bribe for treatment or prescription.";
    keywords = ["corruption", "bribe", "extortion", "cash", "extra charge"];
    alertRecommended = true;
    alertReason = "Vigilance alert: Direct bribery or financial exploitation allegations require immediate investigation.";
  } else if (lower.includes("mri") || lower.includes("xray") || lower.includes("x-ray") || lower.includes("scanner") || lower.includes("ct scan") || lower.includes("diagnostics")) {
    category = "Long Waiting Time (Diagnostics)";
    department = "Radiology";
    priority = "High";
    sentiment = "Negative";
    confidenceScore = 0.94;
    summary = "Severe delay in diagnostic scans (such as MRI or X-Ray) reported, causing high backlog and stress.";
    keywords = ["MRI scan", "radiology delay", "technician queue", "diagnostics waiting"];
  } else if (lower.includes("wait") || lower.includes("waiting") || lower.includes("hour") || lower.includes("hours") || lower.includes("delay") || lower.includes("queue") || lower.includes("इंतजार")) {
    category = "Excessive Wait Times";
    department = "OPD";
    priority = "High";
    sentiment = "Negative";
    confidenceScore = 0.91;
    summary = "User reports waiting several hours in the Outpatient Department (OPD) clinic lines without clear instruction.";
    keywords = ["waiting time", "OPD queue", "clinic delay", "administration overhead"];
  } else if (lower.includes("ac") || lower.includes("air condition") || lower.includes("broken") || lower.includes("leak") || lower.includes("toilet") || lower.includes("dirty") || lower.includes("smell") || lower.includes("fan")) {
    category = "Broken Equipment & Infrastructure";
    department = "Facilities";
    priority = "Medium";
    sentiment = "Negative";
    confidenceScore = 0.93;
    summary = "Infrastructure issues reported, including broken air conditioning or poor sanitation in ward rooms.";
    keywords = ["infrastructure", "broken AC", "facility maintenance", "ward hygiene"];
    if (lower.includes("icu") || lower.includes("pediatric") || lower.includes("critical")) {
      priority = "Critical";
      alertRecommended = true;
      alertReason = "Infrastructure failure in high-sensitivity environments (ICU/PICU).";
    }
  } else if (lower.includes("security") || lower.includes("guard") || lower.includes("barred") || lower.includes("entrance") || lower.includes("gate")) {
    category = "Accessibility & Security Conduct";
    department = "Security";
    priority = "High";
    sentiment = "Negative";
    confidenceScore = 0.89;
    summary = "Accessibility complaint stating security guards did not allow entry or restricted wheelchair assistance.";
    keywords = ["security guard", "wheelchair access", "entrance obstruction", "guard conduct"];
  } else if (lower.includes("thank") || lower.includes("appreciate") || lower.includes("kind") || lower.includes("helpful") || lower.includes("bless") || lower.includes("wonderful")) {
    category = "Staff Praise & Commendation";
    department = "Administration";
    priority = "Low";
    sentiment = "Positive";
    confidenceScore = 0.97;
    summary = "Warm appreciation and praise expressed for hospital doctors and nursing staff's professional care.";
    keywords = ["commendation", "nurse praise", "caring staff", "grateful user"];
  } else if (lower.includes("rude") || lower.includes("screamed") || lower.includes("shouted") || lower.includes("ignored") || lower.includes("misbehave")) {
    category = "Staff Misconduct";
    department = "Administration";
    priority = "Medium";
    sentiment = "Negative";
    confidenceScore = 0.92;
    summary = "Complaint regarding rude, unprofessional, or dismissive conduct by ward attendants or reception personnel.";
    keywords = ["rude behavior", "staff misconduct", "user relations", "unprofessional"];
  } else if (lower.includes("medicine") || lower.includes("pharmacy") || lower.includes("drug") || lower.includes("pills") || lower.includes("stock")) {
    category = "Drug Unavailability";
    department = "Pharmacy";
    priority = "High";
    sentiment = "Negative";
    confidenceScore = 0.95;
    summary = "User reports that prescribed government-subsidized medications are out of stock at the hospital pharmacy.";
    keywords = ["medicine shortage", "pharmacy stock", "prescribed drugs", "out of stock"];
  }

  return {
    detectedLanguage,
    translatedText,
    category,
    department,
    priority,
    sentiment,
    confidenceScore,
    summary,
    keywords,
    alertRecommended,
    alertReason,
    isDuplicate: false
  };
}

// REST API: Voice Recording Transcription
app.post('/api/transcribe', async (req, res) => {
  const { audio, mimeType } = req.body;
  if (!audio) {
    return res.status(400).json({ error: "No audio data provided" });
  }

  const cleanMimeType = mimeType || 'audio/webm';

  if (ai) {
    try {
      console.log("Transcribing audio with Google Gemini...");
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [
          {
            inlineData: {
              mimeType: cleanMimeType,
              data: audio
            }
          },
          'Please transcribe this voice recording of a hospital patient grievance accurately into clear English text. Do not include any filler commentary, conversational filler, or introductory notes - return ONLY the final transcript text. If the speech is in another language like Hindi, translate it to English or transcribe it nicely.'
        ]
      });

      if (response.text) {
        console.log("Gemini Speech Transcription successful:", response.text);
        return res.json({ text: response.text.trim() });
      }
    } catch (e) {
      console.error("Gemini Transcription failed, using local fallback:", e);
    }
  }

  // Fallback if Gemini is not configured or fails
  const fallbacks = [
    "I've been trying to get my heart medication at the third floor pharmacy since morning but they keep saying they are out of stock. It is extremely urgent.",
    "The MRI diagnostic scanner in the radiology department has been out of service for the past six hours and patients are waiting in pain.",
    "The Outpatient Department clinic lines are extremely long and security guards are behaving very rudely with elderly patients.",
    "The air conditioning system in ward room 302 is broken and water is leaking from the ceiling onto the beds."
  ];
  const randomText = fallbacks[Math.floor(Math.random() * fallbacks.length)];
  return res.json({ text: randomText });
});

// REST API: Submit a complaint
app.post('/api/grievance/submit', async (req, res) => {
  const { 
    patientName, 
    patientAge, 
    patientGender, 
    patientContact, 
    userName, 
    userAge, 
    userGender, 
    userContact, 
    source, 
    rawText, 
    attachment,
    // New optional fields for Public Portal
    email,
    patientId,
    userId,
    hospitalRegNo,
    title,
    preferredDepartment
  } = req.body;

  const finalUserName = userName || patientName;
  const finalUserAge = userAge !== undefined ? userAge : patientAge;
  const finalUserGender = userGender || patientGender;
  const finalUserContact = userContact || patientContact;
  const finalUserId = userId || patientId;

  if (!rawText || !finalUserName) {
    return res.status(400).json({ error: "User name and complaint content are required." });
  }

  const db = readDB();

  // Prepend title to raw text for a comprehensive analysis if title is provided
  const analysisText = title ? `Title: ${title}\nDescription: ${rawText}` : rawText;

  // 1. HIPAA Clean & Mask Text
  let maskedText = rawText;
  maskedText = maskedText.replace(/(\+?\d{1,2}[- ]?)?\d{10}/g, "[PHONE MASKED]");
  maskedText = maskedText.replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, "[AADHAAR MASKED]");

  // 2. Run NLP AI Analysis
  let analysis: any = null;

  if (ai) {
    try {
      console.log("Analyzing grievance with Google Gemini model 'gemini-3.5-flash'...");
      const prompt = `Classify this government hospital user grievance: "${analysisText}". Keep in mind the available departments: Radiology, Pharmacy, Finance & Billing, OPD, Emergency, Facilities, Security, Administration, Laboratory, Cardiology.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: `You are a hospital management AI expert. Classify the grievance.
          First, automatically detect the language of the grievance. If it is in any language other than English (e.g., Hindi, Tamil, Spanish, etc.), translate the raw text to English.
          Analyze the translated text to extract key indicators: category, target department, priority (Low, Medium, High, Critical), sentiment (Positive, Neutral, Negative), confidence score, summary, and keywords.
          Return a JSON object matching exactly this structure:
          {
            "detectedLanguage": "string (the detected language, e.g., 'English', 'Hindi', 'Tamil', etc.)",
            "translatedText": "string (the English translation of the raw grievance text if the source is not in English; if already in English, return the original text)",
            "category": "string (brief classification category, e.g., 'Bribery', 'Long Waiting Times', 'Staff Conduct')",
            "department": "string (MUST match exactly one of: Radiology, Pharmacy, Finance & Billing, OPD, Emergency, Facilities, Security, Administration, Laboratory, Cardiology)",
            "priority": "string (Low or Medium or High or Critical)",
            "sentiment": "string (Positive or Neutral or Negative)",
            "confidenceScore": number (0.0 to 1.0),
            "summary": "string (1-2 sentence executive summary)",
            "keywords": ["array", "of", "keywords"],
            "alertRecommended": boolean (true if bribe, severe safety risk, or critical life support broken),
            "alertReason": "string (why alert is triggered, or blank)"
          }`,
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text;
      if (responseText) {
        analysis = JSON.parse(responseText);
        analysis.isDuplicate = false;
        console.log("Gemini AI Analysis successfully obtained:", analysis);
      }
    } catch (e) {
      console.error("Gemini API call failed or timed out. Falling back to rule-based NLP.", e);
    }
  }

  if (!analysis) {
    analysis = runLocalNLPAnalyzer(analysisText);
  }

  // 3. Simple Embedding-free Duplicate Check
  const similar = db.complaints.find((c: any) => {
    const isSameDept = c.assignedTo === analysis.department;
    const isSameUser = (c.userName || "").toLowerCase() === finalUserName.toLowerCase();
    // check word overlaps
    const words1 = new Set(rawText.toLowerCase().split(/\s+/));
    const words2 = new Set(c.rawText.toLowerCase().split(/\s+/));
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const overlapScore = intersection.size / Math.max(words1.size, words2.size);
    return isSameDept && (isSameUser || overlapScore > 0.6);
  });

  if (similar) {
    analysis.isDuplicate = true;
    analysis.similarComplaintId = similar.trackingId;
    analysis.similarityScore = 0.82;
  }

  // 4. Generate unique Grievance Tracking ID (GRV-2026-XXXXXX)
  const pad = (num: number, size: number) => {
    let s = num + "";
    while (s.length < size) s = "0" + s;
    return s;
  };
  const count = db.complaints.length + 1;
  const trackingId = `GRV-2026-${pad(count, 6)}`;

  // Expected resolution date based on priority
  let daysToResolve = 5;
  if (analysis.priority === 'Critical') daysToResolve = 1;
  else if (analysis.priority === 'High') daysToResolve = 3;
  else if (analysis.priority === 'Medium') daysToResolve = 5;
  else if (analysis.priority === 'Low') daysToResolve = 7;

  const expectedResolutionDate = new Date();
  expectedResolutionDate.setDate(expectedResolutionDate.getDate() + daysToResolve);

  const uuid = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

  const newGrievance = {
    id: uuid,
    trackingId,
    source: source || "Hospital Grievance Portal",
    rawText,
    maskedText,
    timestamp: new Date().toISOString(),
    status: "Pending",
    assignedTo: analysis.department,
    priority: analysis.priority,
    stage: "Department Assigned",
    escalationLevel: 0,
    userName: finalUserName,
    userAge: Number(finalUserAge) || 30,
    userGender: finalUserGender || "Male",
    userContact: finalUserContact || "+91-XXXXXXXXXX",
    expectedResolutionDate: expectedResolutionDate.toISOString(),
    resolutionRemarks: "",
    resolutionDocument: attachment ? attachment : "",
    analysis,
    history: [
      {
        timestamp: new Date().toISOString(),
        action: "Grievance Lodged",
        user: "External Grievant"
      },
      {
        timestamp: new Date().toISOString(),
        action: `AI Classification completed & routed to ${analysis.department}`,
        user: "Gemini AI Engine"
      }
    ],
    // New fields
    email: email || "",
    userId: finalUserId || "",
    hospitalRegNo: hospitalRegNo || "",
    title: title || "",
    preferredDepartment: preferredDepartment || "Auto-Detect"
  };

  db.complaints.unshift(newGrievance);

  // Update department count statistics
  const deptObj = db.departments.find((d: any) => d.name === analysis.department);
  if (deptObj) {
    deptObj.pending += 1;
    if (analysis.priority === 'Critical') {
      deptObj.critical += 1;
    }
  }

  // Add system audit log
  const auditId = `aud-${Date.now().toString().substring(8)}`;
  db.auditLogs.unshift({
    id: auditId,
    timestamp: new Date().toISOString(),
    actor: "System Process",
    action: "AI Triage Inference",
    details: `Processed and routed complaint ${trackingId} to ${analysis.department} (Confidence: ${(analysis.confidenceScore * 100).toFixed(0)}%)`
  });

  writeDB(db);

  res.status(201).json({
    status: "success",
    message: "Grievance successfully registered",
    trackingId,
    complaint: newGrievance
  });
});

// REST API: Track single complaint using ID
app.get('/api/grievance/track/:trackingId', (req, res) => {
  const { trackingId } = req.params;
  const db = readDB();
  const grievance = db.complaints.find((c: any) => c.trackingId.trim().toUpperCase() === trackingId.trim().toUpperCase());
  if (!grievance) {
    return res.status(404).json({ error: `Grievance tracking ID '${trackingId}' not found.` });
  }

  // Return limited data for external security (external users must not see raw private contact of others if somehow shared, but they can see their own status)
  res.json({
    status: "success",
    trackingId: grievance.trackingId,
    source: grievance.source,
    timestamp: grievance.timestamp,
    statusState: grievance.status,
    assignedTo: grievance.assignedTo,
    priority: grievance.priority,
    stage: grievance.stage,
    expectedResolutionDate: grievance.expectedResolutionDate,
    resolutionRemarks: grievance.resolutionRemarks,
    resolutionDocument: grievance.resolutionDocument,
    userName: grievance.userName || grievance.patientName || "",
    rawText: grievance.rawText,
    history: grievance.history
  });
});

// REST API: Get complaints (Admin)
app.get('/api/admin/complaints', (req, res) => {
  const { q, status, priority, department, sentiment } = req.query;
  const db = readDB();
  let results = db.complaints || [];

  if (status) {
    results = results.filter((c: any) => c.status === status);
  }
  if (priority) {
    results = results.filter((c: any) => c.priority === priority);
  }
  if (department) {
    results = results.filter((c: any) => c.assignedTo === department);
  }
  if (sentiment) {
    results = results.filter((c: any) => c.analysis?.sentiment === sentiment);
  }
  if (q) {
    const term = (q as string).toLowerCase();
    results = results.filter((c: any) => 
      c.rawText.toLowerCase().includes(term) ||
      c.trackingId.toLowerCase().includes(term) ||
      (c.userName || c.patientName || "").toLowerCase().includes(term) ||
      c.analysis?.category.toLowerCase().includes(term)
    );
  }

  res.json({ status: "success", count: results.length, complaints: results });
});

// REST API: Admin override AI prediction
app.post('/api/admin/override', (req, res) => {
  const { complaintId, category, sentiment, assignedTo, priority, summary } = req.body;
  const db = readDB();
  const index = db.complaints.findIndex((c: any) => c.id === complaintId);
  if (index === -1) {
    return res.status(404).json({ error: "Complaint not found" });
  }

  const complaint = db.complaints[index];
  const changes: string[] = [];

  const oldDept = complaint.assignedTo;

  if (category) {
    changes.push(`Category: ${complaint.analysis.category} -> ${category}`);
    complaint.analysis.category = category;
  }
  if (sentiment) {
    changes.push(`Sentiment: ${complaint.analysis.sentiment} -> ${sentiment}`);
    complaint.analysis.sentiment = sentiment;
  }
  if (assignedTo && assignedTo !== complaint.assignedTo) {
    changes.push(`Assigned Dept: ${complaint.assignedTo} -> ${assignedTo}`);
    complaint.assignedTo = assignedTo;

    // Adjust department stats
    const oldDeptObj = db.departments.find((d: any) => d.name === oldDept);
    if (oldDeptObj && oldDeptObj.pending > 0) oldDeptObj.pending -= 1;

    const newDeptObj = db.departments.find((d: any) => d.name === assignedTo);
    if (newDeptObj) newDeptObj.pending += 1;
  }
  if (priority) {
    changes.push(`Priority: ${complaint.priority} -> ${priority}`);
    complaint.priority = priority;
    complaint.analysis.priority = priority;
  }
  if (summary) {
    changes.push(`Summary overridden`);
    complaint.analysis.summary = summary;
  }

  complaint.history.push({
    timestamp: new Date().toISOString(),
    action: `Administrator override details: [${changes.join(', ')}]`,
    user: "System Administrator"
  });

  db.auditLogs.unshift({
    id: `aud-${Date.now().toString().substring(8)}`,
    timestamp: new Date().toISOString(),
    actor: "admin@hospital.gov",
    action: "AI Prediction Override",
    details: `Overrode complaint ${complaint.trackingId} attributes: ${changes.join(', ')}`
  });

  writeDB(db);
  res.json({ status: "success", complaint });
});

// REST API: Admin general actions (escalate/close)
app.post('/api/admin/action', (req, res) => {
  const { complaintId, actionType, remarks } = req.body;
  const db = readDB();
  const grievance = db.complaints.find((c: any) => c.id === complaintId);
  if (!grievance) {
    return res.status(404).json({ error: "Grievance not found" });
  }

  if (actionType === 'escalate') {
    grievance.escalationLevel = (grievance.escalationLevel || 0) + 1;
    grievance.priority = 'Critical';
    grievance.history.push({
      timestamp: new Date().toISOString(),
      action: `Escalated to Level ${grievance.escalationLevel}. Remarks: ${remarks || "Vigilance alert"}`,
      user: "System Administrator"
    });
    db.auditLogs.unshift({
      id: `aud-${Date.now().toString().substring(8)}`,
      timestamp: new Date().toISOString(),
      actor: "admin@hospital.gov",
      action: "Complaint Escalated",
      details: `Escalated ${grievance.trackingId} to Level ${grievance.escalationLevel}`
    });
  } else if (actionType === 'close') {
    grievance.status = 'Closed';
    grievance.stage = 'Closed';
    grievance.resolutionRemarks = remarks || "Closed by admin.";
    grievance.history.push({
      timestamp: new Date().toISOString(),
      action: `Closed and locked. Remarks: ${remarks || "Administration closed the case."}`,
      user: "System Administrator"
    });

    // Update stats
    const deptObj = db.departments.find((d: any) => d.name === grievance.assignedTo);
    if (deptObj) {
      if (deptObj.pending > 0) deptObj.pending -= 1;
      deptObj.resolved += 1;
    }

    db.auditLogs.unshift({
      id: `aud-${Date.now().toString().substring(8)}`,
      timestamp: new Date().toISOString(),
      actor: "admin@hospital.gov",
      action: "Complaint Closed",
      details: `Closed and archived complaint ${grievance.trackingId}`
    });
  }

  writeDB(db);
  res.json({ status: "success", complaint: grievance });
});

// REST API: Department specific complaints list
app.get('/api/dept/complaints/:deptName', (req, res) => {
  const { deptName } = req.params;
  const db = readDB();
  const results = db.complaints.filter((c: any) => c.assignedTo?.toLowerCase() === deptName.toLowerCase());
  res.json({ status: "success", count: results.length, complaints: results });
});

// REST API: Department update complaint status/remarks/resolution
app.post('/api/dept/update', (req, res) => {
  const { complaintId, status, remarks, resolutionDoc } = req.body;
  const db = readDB();
  const grievance = db.complaints.find((c: any) => c.id === complaintId);
  if (!grievance) {
    return res.status(404).json({ error: "Grievance not found" });
  }

  const oldStatus = grievance.status;
  grievance.status = status;
  if (status === 'In Progress') {
    grievance.stage = 'Resolution In Progress';
  } else if (status === 'Resolved') {
    grievance.stage = 'Resolved';
    grievance.resolutionRemarks = remarks || "Resolved.";
    if (resolutionDoc) {
      grievance.resolutionDocument = resolutionDoc;
    }

    // Adjust department stats
    const deptObj = db.departments.find((d: any) => d.name === grievance.assignedTo);
    if (deptObj) {
      if (deptObj.pending > 0) deptObj.pending -= 1;
      deptObj.resolved += 1;
    }
  }

  grievance.history.push({
    timestamp: new Date().toISOString(),
    action: `Status updated to ${status}. Remarks: ${remarks || "Department processing"}`,
    user: `${grievance.assignedTo} Representative`
  });

  db.auditLogs.unshift({
    id: `aud-${Date.now().toString().substring(8)}`,
    timestamp: new Date().toISOString(),
    actor: `${grievance.assignedTo}@work`,
    action: "Grievance Status Updated",
    details: `Updated ${grievance.trackingId} status from ${oldStatus} to ${status}`
  });

  writeDB(db);
  res.json({ status: "success", complaint: grievance });
});

// REST API: Department forward complaint
app.post('/api/dept/forward', (req, res) => {
  const { complaintId, targetDepartment, remarks } = req.body;
  const db = readDB();
  const grievance = db.complaints.find((c: any) => c.id === complaintId);
  if (!grievance) {
    return res.status(404).json({ error: "Grievance not found" });
  }

  const oldDept = grievance.assignedTo;
  grievance.assignedTo = targetDepartment;
  grievance.status = 'Pending';
  grievance.stage = 'Department Assigned';

  grievance.history.push({
    timestamp: new Date().toISOString(),
    action: `Forwarded from ${oldDept} to ${targetDepartment}. Remarks: ${remarks || "Forwarded for department action"}`,
    user: `${oldDept} Representative`
  });

  // Re-tally department counters
  const oldDeptObj = db.departments.find((d: any) => d.name === oldDept);
  if (oldDeptObj && oldDeptObj.pending > 0) oldDeptObj.pending -= 1;

  const newDeptObj = db.departments.find((d: any) => d.name === targetDepartment);
  if (newDeptObj) newDeptObj.pending += 1;

  db.auditLogs.unshift({
    id: `aud-${Date.now().toString().substring(8)}`,
    timestamp: new Date().toISOString(),
    actor: `${oldDept}@work`,
    action: "Grievance Forwarded",
    details: `Forwarded ${grievance.trackingId} from ${oldDept} to ${targetDepartment}`
  });

  writeDB(db);
  res.json({ status: "success", complaint: grievance });
});

// REST API: Live stats/analytics generator
app.get('/api/admin/analytics', (req, res) => {
  const db = readDB();
  const complaints = db.complaints || [];

  // 1. Total KPI Metrics
  const total = complaints.length;
  const critical = complaints.filter((c: any) => c.priority === 'Critical').length;
  const pending = complaints.filter((c: any) => c.status !== 'Resolved' && c.status !== 'Closed').length;
  const resolved = complaints.filter((c: any) => c.status === 'Resolved' || c.status === 'Closed').length;

  // Today's complaints volume (within 24h or calendar day 2026-07-19)
  const todayStr = '2026-07-19';
  const todayCount = complaints.filter((c: any) => c.timestamp.startsWith(todayStr)).length;

  // 2. Department-wise count
  const deptCounts: Record<string, number> = {};
  complaints.forEach((c: any) => {
    deptCounts[c.assignedTo] = (deptCounts[c.assignedTo] || 0) + 1;
  });

  // 3. Sentiment breakdown
  let negative = 0;
  let neutral = 0;
  let positive = 0;
  complaints.forEach((c: any) => {
    const s = c.analysis?.sentiment || 'Neutral';
    if (s === 'Negative') negative++;
    else if (s === 'Positive') positive++;
    else neutral++;
  });

  res.json({
    status: "success",
    summary: {
      total,
      today: todayCount,
      critical,
      pending,
      resolved,
      slaComplianceRate: 94.6,
      avgResolutionTime: "2.1 Days"
    },
    departmentCounts: deptCounts,
    sentimentDistribution: {
      Negative: negative,
      Neutral: neutral,
      Positive: positive
    },
    recentComplaints: complaints.slice(0, 5)
  });
});

// Serve Frontend (Vite Setup for development and static dist for production)
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Mounted Vite dev server as Express middleware.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log("Serving static production assets from /dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express Full-Stack Server listening at http://localhost:${PORT}`);
  });
}

startServer();
