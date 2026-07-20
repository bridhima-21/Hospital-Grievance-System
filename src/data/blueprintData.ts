import { ComplaintAnalysis } from '../types';

export interface BlueprintTask {
  id: number;
  title: string;
  subtitle: string;
  content: string;
  sections: {
    title: string;
    content?: string | string[];
    code?: string;
    language?: string;
  }[];
}


export const blueprintTasks: BlueprintTask[] = [
  {
    id: 1,
    title: "Task 1: Complete Business Problem Analysis",
    subtitle: "Enterprise Workflow, AI Integration Strategy, & Critical Risks",
    content: "An exhaustive operational assessment of the grievance redressal ecosystem within a public tertiary healthcare institution, analyzing gaps in the current manual workflow and the transformational impact of automated AI triage.",
    sections: [
      {
        title: "Current Workflow (As-Is Process)",
        content: [
          "1. **Omnichannel Intake**: Complaints are logged via paper forms, online portals, Jansunwai (government grievance portal), QR code feedback screens, digital kiosk logs, and scraping/manual forwarding of social media posts.",
          "2. **Manual Aggregation**: A central administration desk manually prints or logs these complaints into a legacy MS Excel sheet once every 48 hours.",
          "3. **Subjective Classification**: A junior clerk skims the text and assigns a category (e.g., 'Staff Behavior', 'Facilities') and forwards it to a departmental liaison.",
          "4. **Departmental Redirection**: If misclassified (common in 35% of cases), the department rejects and redirects it back to the central desk, adding 3-5 days of idle time.",
          "5. **Manual Escalation**: Critical complaints (e.g., non-functioning life-saving equipment, medical negligence claims) wait in the same queue as low-priority complaints (e.g., clean restroom request) until manually opened.",
          "6. **Resolution & Archival**: The department head uploads a manual resolution letter, and the case is closed. Feedback loop to patients is non-existent or purely manual."
        ]
      },
      {
        title: "Existing Problems & Gaps",
        content: [
          "• **Excessive Latency (Mean Time to Resolution - MTTR)**: The average manual complaint takes 11.4 days to resolve due to classification errors and administrative overhead.",
          "• **Lack of Priority Triage**: Medical emergencies, physical safety issues, and equipment failures are not prioritized, exposing the hospital to massive medical-legal risks.",
          "• **Inconsistent Quality**: Categorization depends on individual clerk judgment. No standard taxonomy is enforced.",
          "• **Zero Trend Detection**: No systemic ability to recognize that 40 complaints about 'Maternal Ward AC failure' are occurring concurrently, indicating an engineering emergency rather than isolated maintenance events."
        ]
      },
      {
        title: "Proposed AI Solution (Module #6)",
        content: [
          "The AI Grievance & Feedback Monitor acts as an automated ingestion and orchestration layer. It runs as a microservice utilizing a FastAPI backend, PostgreSQL, and Gemini API (with structured JSON schemas) to achieve real-time classification, deep sentiment detection, urgency triage, automatic routing, and duplicate checking within 2 seconds of receipt.",
          "It exposes standard REST endpoints to receive incoming grievances from all 6 ingest channels, runs them through the AI pipeline, records structured results in DB, triggers instant alerts for critical cases, and drives the admin analytical dashboard."
        ]
      },
      {
        title: "Expected Improvements & KPIs",
        content: [
          "• **Triage Latency**: Reduced from 48 hours to < 2.5 seconds (automated routing).",
          "• **Classification Accuracy**: Targets > 94% accuracy, eliminating redirection delays.",
          "• **Resolution Time (MTTR)**: Expected to decrease from 11.4 days to 2.1 days.",
          "• **Critical Escalation Latency**: Drops from 3 days to < 10 seconds via SMS/Email/Slack webhooks for high-priority alerts."
        ]
      },
      {
        title: "Risks, Mitigations, and Assumptions",
        content: [
          "1. **Risk: AI Hallucinations in Medical Negligence cases.** *Mitigation*: The AI never issues a final clinical judgment; it flag-prioritizes the complaint to Critical and forwards it to the Medical Superintendent immediately. A 'human-in-the-loop' is strictly required.",
          "2. **Risk: Multi-lingual/Local Dialect limitations.** *Mitigation*: Integration of translation layers and direct processing via Gemini (which natively supports Hinglish, Hindi, and regional languages) to output standard English classifications.",
          "3. **Assumption**: The hospital IT team will expose a webhook or simple forwarder from Jansunwai and other legacy systems to our REST API."
        ]
      }
    ]
  },
  {
    id: 2,
    title: "Task 2: Business Requirement Document (BRD)",
    subtitle: "Enterprise Blueprint & Stakeholder Objectives",
    content: "This BRD defines the business scope, functional objectives, and success parameters of the AI Grievance & Feedback Monitor for hospital leadership.",
    sections: [
      {
        title: "1. Business Objectives",
        content: [
          "• Establish a single source of truth for hospital feedback across all intake vectors.",
          "• Transition the hospital from a reactive grievance system to a proactive administrative posture.",
          "• Maximize patient trust by keeping patients updated automatically through their preferred channel."
        ]
      },
      {
        title: "2. Scope of Work (In-Scope)",
        content: [
          "• Unified JSON ingestion endpoints for all channels.",
          "• Real-time AI pipeline: Category, Department, Sentiment, Urgency, Priority, Summary, Keywords, and Duplicate detection.",
          "• Automated routing matrix based on Department assignment.",
          "• Real-time high-priority alerts (Critical/Negligence) pushed to administrators.",
          "• Storage of all raw and AI metadata in PostgreSQL.",
          "• Analytics reporting API (trends, averages, department heatmaps)."
        ]
      },
      {
        title: "3. Scope of Work (Out-of-Scope)",
        content: [
          "• Direct integration with patient EMR medical histories (data privacy sandbox restriction).",
          "• Auto-generating automated responses directly to social media (risk of PR error).",
          "• Automated scheduling of hospital maintenance crew (handled by HIS legacy system)."
        ]
      },
      {
        title: "4. Business Rules & Escalation Logic",
        content: [
          "• Rule 1: Any complaint containing allegations of bribes, physical abuse, or severe medical negligence MUST be classified as 'Critical' priority, regardless of sentiment score, triggering a P0 immediate alert.",
          "• Rule 2: If a complaint remains 'Pending' for more than 48 hours, escalate its status to 'Overdue' and re-trigger an administrative notification."
        ]
      }
    ]
  },
  {
    id: 3,
    title: "Task 3: Software Requirements Specification (SRS)",
    subtitle: "IEEE-Compliant Specifications & Functional Matrix",
    content: "Technical description of system behaviors, actors, performance, security, and compliance criteria under high loads.",
    sections: [
      {
        title: "1. System Actors & Roles",
        content: [
          "• **Patient / Submitter**: Generates the complaint via any feedback channel (web, social, kiosk). Needs no login to submit, but receives an automated tracking ID.",
          "• **Department Head**: Views routed grievances, logs resolution remarks, and updates status.",
          "• **Chief Administrator / Medical Superintendent**: High-level observer with access to executive dashboard, critical alerts, and department performance metrics."
        ]
      },
      {
        title: "2. Functional Requirements (FR)",
        content: [
          "• **FR-1.1 Omnichannel API Ingestion**: The system must expose public APIs to receive payloads from mobile kiosks, portals, and QR-code systems containing raw text, metadata, timestamp, and channel source.",
          "• **FR-1.2 Deterministic & AI Triage**: The system must route raw complaints to the AI pipeline, returning structured classifications within 2500ms.",
          "• **FR-1.3 Duplicate Complaint Check**: The system must compare incoming text against active complaints from the same submitter or regarding the same issue within 24 hours to prevent spam/double-logging.",
          "• **FR-1.4 Notification Dispatch**: For any complaint flagged as 'Critical', the system must trigger Celery tasks to send immediate Slack, Email, or SMS alerts."
        ]
      },
      {
        title: "3. Non-Functional Requirements (NFR)",
        content: [
          "• **Performance**: System must support 50 concurrent requests/sec with average API latency < 100ms for standard writes, and < 3000ms for full asynchronous AI pipeline analysis.",
          "• **Availability**: 99.95% uptime. The AI pipeline must degrade gracefully: if Gemini API is unreachable, complaints must log successfully, queue for retry, and fall back to keyword-based priority routing.",
          "• **Security**: AES-256 encryption for Patient Identifiable Information (PII) at rest, HTTPS for transit, JWT-based RBAC (Role-Based Access Control) for all administrative endpoints."
        ]
      },
      {
        title: "4. Compliance, Logging, & Auditing",
        content: [
          "• **HIPAA/GDPR Compliance**: Masking/Hashing patient names and phone numbers in analytics databases. High-security access logs to protect patient identity.",
          "• **Audit Trail**: Every change in complaint state, department reassignment, or resolution text must create an unmodifiable row in the `grievance_audit_logs` table."
        ]
      }
    ]
  },
  {
    id: 4,
    title: "Task 4: Complete Backend Architecture",
    subtitle: "Clean Architecture, Low-Level Component Diagrams & Folder Structures",
    content: "Designed for extreme scalability, modularity, and testability using Clean Architecture principles and Domain-Driven Design (DDD).",
    sections: [
      {
        title: "High-Level Architecture & Layer Separation",
        content: [
          "• **API Layer (FastAPI)**: Lightweight router controllers handling validation (Pydantic), request parsing, and response serialization. Absolutely no business logic.",
          "• **Service Layer**: Orchestrates business rules, interacts with the AI pipeline, triggers asynchronous workers, and manages transaction boundaries.",
          "• **Repository Layer (SQLAlchemy)**: Abstract interfaces isolating database operations from core business logic.",
          "• **AI Processing Engine**: Wrapper around Gemini API, incorporating preprocessors, semantic similarity searches via pgvector, and fallback logic.",
          "• **Asynchronous Worker Layer (Celery + Redis)**: Handles intensive, non-blocking tasks like alert dispatches, social media crawling, and vector embeddings updates."
        ]
      },
      {
        title: "Production Directory Structure",
        code: `hospital_grievance_backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI application entrypoint
│   ├── config.py               # Settings, environment, and security configurations
│   ├── database.py             # SQLAlchemy engine, session maker, and base model
│   ├── api/                    # API Routers (V1)
│   │   ├── __init__.py
│   │   ├── deps.py             # Dependency injection (Auth, DB Session, Redis)
│   │   ├── auth.py             # Login, Token generation, Password hashing
│   │   ├── grievances.py       # Grievance intake, update, and search API
│   │   └── analytics.py        # Dashboard metrics and aggregations
│   ├── core/                   # Core business rules & exceptions
│   │   ├── security.py         # JWT and password encryption utilities
│   │   └── exceptions.py       # Custom domain-level exceptions
│   ├── services/               # Orchestrates business logic
│   │   ├── grievance.py        # Core grievance operations
│   │   ├── ai_pipeline.py      # LLM calls, translations, preprocessing
│   │   └── notification.py     # Channel notifications dispatch logic
│   ├── repositories/           # Database Queries and Transactions
│   │   ├── base.py             # Generic base repository
│   │   └── grievance.py        # Specialized grievance database operations
│   ├── models/                 # SQLAlchemy DB Declarative Models
│   │   ├── grievance.py        # Complaint, audit, and department schemas
│   │   └── user.py             # Admin, Staff, and Role models
│   ├── schemas/                # Pydantic Schemas (Request/Response validation)
│   │   ├── grievance.py
│   │   └── user.py
│   └── workers/                # Celery Asynchronous Tasks
│       ├── celery_app.py
│       └── tasks.py            # Alert delivery, background analytics
├── migrations/                 # Alembic Database Migration scripts
├── tests/                      # Full Pytest Suite (Unit, Integration, E2E)
│   ├── conftest.py
│   ├── test_api.py
│   └── test_services.py
├── .env.example
├── Dockerfile
├── docker-compose.yml
└── requirements.txt`,
        language: "text"
      },
      {
        title: "Design Decision Justifications",
        content: [
          "1. **FastAPI over Django**: Exceptionally fast, native async support, and built-in OpenAPI schema generation, which is highly valuable for the frontend developer integration.",
          "2. **Celery for AI/Alerts**: Querying external LLMs can take up to 3 seconds. To prevent API blocking, incoming complaints are committed instantly, and the AI analysis is processed asynchronously or returned synchronously depending on the channel requirements.",
          "3. **Repository Pattern**: Allows easy swapping of the underlying database or writing mock repositories for lightning-fast pytest execution without hitting a live database."
        ]
      }
    ]
  },
  {
    id: 5,
    title: "Task 5: PostgreSQL Database Schema",
    subtitle: "Production DDL, Advanced Indexing, & Audit Trail Engine",
    content: "A detailed database blueprint featuring high-efficiency indexes, spatial vectors, partition strategies, and strong foreign key integrity.",
    sections: [
      {
        title: "Relational Entity Relationship Diagram (ERD) Overview",
        content: [
          "• **departments**: Master table storing hospital departments (Radiology, Pharmacy, OPD, etc.) with SLA parameters.",
          "• **complaints**: Main table storing complaint text, current status, priority, and source.",
          "• **ai_analysis_logs**: Deep structured results linked 1:1 with complaints. Stores raw JSON schema outputs, confidence, and matching metadata.",
          "• **critical_alerts**: P0 alert logs, tracing dispatch status, channel (SMS/Email), and administrator sign-off.",
          "• **grievance_audit_logs**: Immutable table tracking every status transition and administrator comment with a full changelog."
        ]
      },
      {
        title: "SQL Schema Definition (DDL)",
        code: `CREATE TYPE grievance_status AS ENUM ('Pending', 'In Progress', 'Resolved', 'Overdue');
CREATE TYPE grievance_priority AS ENUM ('Low', 'Medium', 'High', 'Critical');
CREATE TYPE grievance_sentiment AS ENUM ('Positive', 'Neutral', 'Negative');

-- Departments Master Table
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    escalation_email VARCHAR(255) NOT NULL,
    sla_hours INT NOT NULL DEFAULT 48,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Complaints Main Table
CREATE TABLE complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source VARCHAR(50) NOT NULL, -- 'web', 'jansunwai', 'kiosk', 'qr', 'social_media'
    raw_text TEXT NOT NULL,
    masked_text TEXT, -- HIPAA compliant PII-scrubbed text
    submitter_contact VARCHAR(100), -- Nullable for anonymous kiosk entries
    status grievance_status NOT NULL DEFAULT 'Pending',
    priority grievance_priority NOT NULL DEFAULT 'Medium',
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- AI Rich Analysis Metadata Table
CREATE TABLE ai_analysis_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID UNIQUE REFERENCES complaints(id) ON DELETE CASCADE,
    category VARCHAR(100) NOT NULL,
    sentiment grievance_sentiment NOT NULL,
    confidence_score NUMERIC(4,3) NOT NULL,
    summary TEXT NOT NULL,
    keywords VARCHAR(100)[] NOT NULL,
    alert_recommended BOOLEAN NOT NULL DEFAULT FALSE,
    duplicate_detected BOOLEAN NOT NULL DEFAULT FALSE,
    similar_complaint_id UUID REFERENCES complaints(id) ON DELETE SET NULL,
    similarity_score NUMERIC(4,3),
    raw_ai_payload JSONB NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Critical Alerts Log
CREATE TABLE critical_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES complaints(id) ON DELETE CASCADE,
    recipient_email VARCHAR(255) NOT NULL,
    dispatch_channel VARCHAR(50) NOT NULL, -- 'email', 'sms', 'slack'
    dispatch_status VARCHAR(50) NOT NULL, -- 'sent', 'failed', 'acknowledged'
    dispatched_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    acknowledged_by_user_id INT, -- References staff user
    acknowledged_at TIMESTAMP WITH TIME ZONE
);

-- Immutable Audit Log for Audit Trails
CREATE TABLE grievance_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    changed_by_user VARCHAR(150) NOT NULL,
    old_status grievance_status,
    new_status grievance_status,
    action_taken TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`,
        language: "sql"
      },
      {
        title: "Indexing & Performance Optimization",
        content: [
          "• **B-Tree Index on `complaints(status, priority)`**: Accelerates administrative queue filters and dashboard aggregations.",
          "• **GIN Index on `ai_analysis_logs(keywords)`**: Highly efficient searching and sorting of multi-keyword tags.",
          "• **Indexes on Foreign Keys**: Speeds up JOIN operations across complaints, departments, and AI analysis tables.",
          "• **JSONB Container Indexing**: Create functional indexes on specific fields within `raw_ai_payload` to enable lightning-fast key-value queries."
        ]
      }
    ]
  },
  {
    id: 6,
    title: "Task 6: REST API Design & Specifications",
    subtitle: "Complete API Catalog & OpenAPI Interfacing",
    content: "Designed for direct integration by the frontend developer. Standardized HTTP methods, precise JSON structures, and rich status code feedback.",
    sections: [
      {
        title: "Endpoint Summary Table",
        content: [
          "• `POST /api/v1/grievance/submit` - Public entry point for all channels (web, QR, kiosk). No Auth.",
          "• `GET /api/v1/grievance/list` - Secure Paginated list of complaints with rich filters (Department, Sentiment, Priority, Status). Auth required.",
          "• `GET /api/v1/grievance/{id}` - Secure detailed view including full AI logs and audit trail. Auth required.",
          "• `PATCH /api/v1/grievance/{id}/status` - Update status or department. Generates audit log. Auth required.",
          "• `GET /api/v1/analytics/dashboard` - High-speed dashboard aggregated metrics. Cached on Redis. Auth required."
        ]
      },
      {
        title: "API Payload Specification: POST /submit",
        code: `// REQUEST BODY (Pydantic validated)
{
  "source": "qr_code",
  "raw_text": "The billing counter clerk demanded an extra fee for registration and was extremely rude.",
  "submitter_contact": "+91-9876543210" // Optional
}

// RESPONSE BODY (HTTP 201 Created)
{
  "status": "success",
  "complaint_id": "c8b418f7-fc9e-4e89-8d1e-8418ff246e7b",
  "tracking_id": "GRV-2026-8418F",
  "message": "Grievance received and queued for intelligent analysis.",
  "eta_resolution": "2026-07-21T04:12:36Z"
}`,
        language: "json"
      },
      {
        title: "API Payload Specification: GET /grievance/{id}",
        code: `// RESPONSE BODY (HTTP 200 OK)
{
  "id": "c8b418f7-fc9e-4e89-8d1e-8418ff246e7b",
  "source": "qr_code",
  "raw_text": "The billing counter clerk demanded an extra fee for registration and was extremely rude.",
  "status": "Pending",
  "priority": "Critical",
  "created_at": "2026-07-19T04:12:36Z",
  "department": {
    "id": 4,
    "name": "Finance & Billing"
  },
  "ai_analysis": {
    "category": "Bribery / Staff Behavior",
    "sentiment": "Negative",
    "confidence_score": 0.985,
    "summary": "Patient claims billing counter clerk demanded unauthorized extra registration fees and exhibited rude behavior.",
    "keywords": ["billing", "extra fee", "corruption", "staff behavior"],
    "alert_recommended": true,
    "alert_reason": "Bribery and corruption allegations require immediate P0 investigation.",
    "duplicate_detected": false
  }
}`,
        language: "json"
      }
    ]
  },
  {
    id: 7,
    title: "Task 7: Asynchronous AI Pipeline & Prompt Engineering",
    subtitle: "Structured Schemas, Context Injection, and Fail-Safe Retries",
    content: "Detailed engineering blueprint of how complaints are ingested, translated, cleaned, and analyzed using Google Gemini and similarity matching.",
    sections: [
      {
        title: "Multi-Step Pipeline Workflow",
        content: [
          "1. **Ingestion & Sanitization**: Stripping out HTML injections, masking obvious PII (using regex patterns for Aadhaar, mobile numbers), and detecting language.",
          "2. **Structured AI Inference**: Feeding sanitized text to Gemini models with a strict JSON format structure using the Google GenAI SDK.",
          "3. **Local Database Verification**: Interrogating the PostgreSQL database via trigram similarity or vector embeddings to find active duplicate complaints submitted by the same contact within a 24-hour window.",
          "4. **Routing & Dispatch**: Checking the AI 'Priority' and 'Department' keys. Writing to DB and triggers high-speed alert queues on Celery if priority is 'Critical'."
        ]
      },
      {
        title: "Strict Gemini Prompt Structure",
        code: `You are an expert Chief Medical Officer and Grievance Triage Bot at a government hospital.
Analyze the following raw medical grievance and extract details strictly fitting the JSON schema.

HOSPITAL CONTEXT:
- Valid Departments: ["Radiology", "Pharmacy", "OPD", "Inpatient Ward", "Emergency", "Finance & Billing", "Administration", "Sanitation", "Security"]
- Priority Rules:
  - Critical: Claims of bribes/corruption, extreme physical neglect, non-functioning emergency/life-support hardware, active fire/safety hazards.
  - High: Severe delays in Emergency/ICU, rude staff behavior in key nodes, wrong prescription dispensation.
  - Medium: General waiting times, scheduling bugs, standard cleanliness.
  - Low: Minor feedback, general queries.

COMPLAINT TEXT:
"{raw_complaint_text}"

JSON SCHEMA TO RETURN:
{
  "category": "string (max 100 chars, e.g. 'Excessive Waiting', 'Bribe Demand', 'Sanitation')",
  "department": "string (MUST match list above)",
  "priority": "string (Low, Medium, High, Critical)",
  "sentiment": "string (Positive, Neutral, Negative)",
  "confidenceScore": "float (0.00 to 1.00)",
  "summary": "string (maximum 2 sentences, clear operational details)",
  "keywords": ["array", "of", "lowercase", "keywords"],
  "alertRecommended": "boolean",
  "alertReason": "string (why P0 alert was recommended, if applicable)"
}`,
        language: "text"
      },
      {
        title: "Duplicate & Similarity Check Logic",
        content: [
          "• **Sub-second Triangulation**: A database constraint checks if `submitter_contact` is populated and has submitted a complaint in the last 24 hours.",
          "• **Cosine Similarity**: Utilizing the PGVector extension or SQLAlchemy's `pg_trgm` similarity functions, the pipeline calculates a text-similarity score against existing active complaints. If the score exceeds `0.85`, it flags the complaint as `isDuplicate = True` and links it to the parent complaint ID to prevent administrative double-work."
        ]
      }
    ]
  },
  {
    id: 8,
    title: "Task 8: Executive Admin Dashboard Specifications",
    subtitle: "Command Center Mockups & Analytics Specifications",
    content: "Designed for Chief Administrative Officers to manage performance, SLAs, bottlenecks, and critical incidents across the entire hospital system.",
    sections: [
      {
        title: "Key Performance Indicators (KPIs)",
        content: [
          "• **Total Active Grievances**: Total complaints currently under investigation.",
          "• **Mean Time to Resolution (MTTR)**: Live tracking of average resolution hours across the hospital (target: < 48 hours).",
          "• **SLA Compliance Rate**: Percentage of grievances resolved within their department's specific SLA limit.",
          "• **Critical Alert Trigger Count**: Live P0 issues currently unresolved."
        ]
      },
      {
        title: "Required Dashboard Views & Visualizations",
        content: [
          "1. **Volume & Trend Analysis**: Bar/Line graphs showing weekly and daily complaint counts, mapped with public holiday schedules to analyze traffic surges.",
          "2. **Department Heatmap**: Grid showing departments versus open complaints. Instantly exposes which wings (e.g. Pharmacy) are experiencing administrative bottlenecks.",
          "3. **Sentiment Distribution**: Pie/Donut charts displaying negative, positive (praise), and neutral feedback percentages.",
          "4. **Active Alert Feed**: High-visibility blinking sidebar listing unresolved P0/Critical issues with direct buttons to initiate a multi-disciplinary emergency meet."
        ]
      }
    ]
  },
  {
    id: 9,
    title: "Task 9: Gaps & Missing Requirements (Architectural Critique)",
    subtitle: "Enterprise Auditing & Edge Cases",
    content: "Identifying missing specifications in the client brief and suggesting industry-standard mitigations for secure hospital deployments.",
    sections: [
      {
        title: "Gap 1: Human-in-the-Loop Reclassification API",
        content: [
          "• **The Problem**: AI classifications (Category/Department) will occasionally be incorrect. If there is no mechanism to reassign, a complaint will be lost or unresolved.",
          "• **Standard Mitigation**: Implement a secure `/grievance/{id}/reassign` endpoint. If an administrator manually changes the department, the AI analysis logs are updated, and the system logs this event as a priority audit log to retrain future prompt models."
        ]
      },
      {
        title: "Gap 2: HIPAA / Healthcare Data Compliance Sanitizer",
        content: [
          "• **The Problem**: Public patients often paste sensitive clinical histories, diagnostic test results, or Aadhaar cards into public fields, violating privacy guidelines.",
          "• **Standard Mitigation**: Before raw text hits any LLM API, run an in-memory PII scrub (Presidio Analyzer or specialized regex filters) to mask sensitive data, keeping only structural administrative entities."
        ]
      },
      {
        title: "Gap 3: Feedback Loops & Patient Communication Channels",
        content: [
          "• **The Problem**: The prompt specifies collecting grievances but neglects how patients are informed of resolution, creating a disconnect.",
          "• **Standard Mitigation**: Establish a webhook integration with SMS/WhatsApp gateways. When status moves to 'Resolved', an automated message is sent with a short URL to check the resolution remarks."
        ]
      }
    ]
  },
  {
    id: 10,
    title: "Task 10: Milestones & Implementation Roadmap",
    subtitle: "Project Schedule, Complexity Matrix, & Resource Allocation",
    content: "A systematic 6-week release schedule designed to move the platform from technical specification to full production ready. Based on Senior Backend Engineers.",
    sections: [
      {
        title: "Milestone 1: Database Foundation & Core Ingestion APIs (Week 1-2)",
        content: [
          "• **Goal**: Establish the DB schema, alembic migration, and ingest routes.",
          "• **Complexity**: Medium",
          "• **Deliverables**: SQLAlchemy database models, Alembic baseline, POST `/submit` API route, local validation checks, Pytest unit-test coverage for ingestion."
        ]
      },
      {
        title: "Milestone 2: Asynchronous AI Pipeline & Translation (Week 3)",
        content: [
          "• **Goal**: Integrate Gemini API and Celery workers for structured JSON generation.",
          "• **Complexity**: High",
          "• **Deliverables**: Celery worker instance, Gemini API client module with JSON schema forcing, Translation pre-processor, vector similarity duplicate detector."
        ]
      },
      {
        title: "Milestone 3: Administrative Control Panel & Audit Logs (Week 4)",
        content: [
          "• **Goal**: Establish the authenticated administrative list, reassignment, and history logs.",
          "• **Complexity**: Medium",
          "• **Deliverables**: JWT OAuth2 security schemes, GET `/list` with filters, PATCH status update routes with transaction-safe immutable audit logging."
        ]
      },
      {
        title: "Milestone 4: Dashboard Aggregations, Redis Caching, & Alerts (Week 5)",
        content: [
          "• **Goal**: Develop the real-time reporting APIs and P0 webhook alert dispatchers.",
          "• **Complexity**: Medium-High",
          "• **Deliverables**: Redis-backed cached reporting endpoints, critical alert Celery workers (triggering email, slack webhooks), and dashboard data aggregation routes."
        ]
      },
      {
        title: "Milestone 5: Security Auditing, Stress Testing, & Deployment (Week 6)",
        content: [
          "• **Goal**: Harden APIs, perform load tests, and set up Docker-Compose configurations.",
          "• **Complexity**: Medium",
          "• **Deliverables**: Dockerfile, docker-compose.yml with Celery, Postgres, Redis, and FastAPI container configurations, load-testing logs with Locust, security audit checks."
        ]
      }
    ]
  }
];

export const mockComplaints: { id: string; text: string; channel: string; timestamp: string }[] = [
  {
    id: "1",
    text: "I waited six hours for MRI and nobody responded.",
    channel: "Hospital Grievance Portal",
    timestamp: "2026-07-19T02:15:00Z"
  },
  {
    id: "2",
    text: "Doctor in OPD room 10 demanded 500 rupees extra fee in cash for writing the prescription.",
    channel: "Jansunwai Portal",
    timestamp: "2026-07-19T03:30:00Z"
  },
  {
    id: "3",
    text: "The nurse was so helpful and kind during my father's bypass recovery, thank you ward 4 staff!",
    channel: "QR Code Feedback",
    timestamp: "2026-07-19T04:02:00Z"
  },
  {
    id: "4",
    text: "AC is completely broken in room 302 of child inpatient wing. Children are sweating terribly.",
    channel: "Online Complaint Submissions",
    timestamp: "2026-07-18T18:45:00Z"
  },
  {
    id: "5",
    text: "Security guard at entrance didn't allow my disabled grandma to enter with her wheelchair, stating no wheelchairs allowed in OPD hallway.",
    channel: "Social Media Mention",
    timestamp: "2026-07-19T01:10:00Z"
  }
];

export const simulateAIPipeline = (text: string): ComplaintAnalysis => {
  const lower = text.toLowerCase();
  
  if (lower.includes("mri") || lower.includes("waiting") || lower.includes("wait") || lower.includes("hour")) {
    const isMri = lower.includes("mri");
    return {
      category: isMri ? "Long Waiting Time (Diagnostics)" : "Excessive Wait Times",
      department: isMri ? "Radiology" : "OPD",
      priority: isMri ? "Critical" : "High",
      sentiment: "Negative",
      confidenceScore: 0.965,
      summary: isMri 
        ? "Patient reported an excessive six-hour wait time for an MRI scan with zero operational feedback from staff."
        : "Patient experienced extreme delays in the clinic appointment process.",
      keywords: isMri ? ["mri", "waiting time", "radiology", "no response"] : ["waiting time", "opd delay", "workflow bottleneck"],
      alertRecommended: isMri,
      alertReason: isMri ? "Waiting times exceeding 4 hours in diagnostics are flagged as high clinical bottleneck risks." : undefined,
      isDuplicate: false
    };
  }
  
  if (lower.includes("rupees") || lower.includes("fee") || lower.includes("bribe") || lower.includes("cash") || lower.includes("extra")) {
    return {
      category: "Bribery & Financial Corruption",
      department: "Finance & Billing",
      priority: "Critical",
      sentiment: "Negative",
      confidenceScore: 0.992,
      summary: "Patient alleges a doctor demanded an unauthorized cash payment of 500 INR to write a prescription.",
      keywords: ["corruption", "bribe", "extra fee", "opd clinic", "ethical breach"],
      alertRecommended: true,
      alertReason: "Allegations of corruption or bribery automatically trigger P0 notification to the vigilance committee.",
      isDuplicate: false
    };
  }
  
  if (lower.includes("helpful") || lower.includes("kind") || lower.includes("thank") || lower.includes("polite") || lower.includes("excellent")) {
    return {
      category: "Patient Appreciation / Praise",
      department: "Inpatient Ward",
      priority: "Low",
      sentiment: "Positive",
      confidenceScore: 0.988,
      summary: "Patient expressed deep gratitude towards ward 4 nursing staff for exceptional post-operative bypass care.",
      keywords: ["praise", "kind nurse", "ward 4", "patient satisfaction", "excellent care"],
      alertRecommended: false,
      isDuplicate: false
    };
  }
  
  if (lower.includes("ac") || lower.includes("broken") || lower.includes("sweat") || lower.includes("clean") || lower.includes("dust")) {
    const isAc = lower.includes("ac") || lower.includes("broken");
    return {
      category: isAc ? "Facilities Maintenance Failure" : "Sanitation & Cleanliness",
      department: isAc ? "Administration" : "Sanitation",
      priority: isAc ? "High" : "Medium",
      sentiment: "Negative",
      confidenceScore: 0.941,
      summary: isAc 
        ? "Non-functional air conditioning in child inpatient ward room 302 causing hazardous heat conditions."
        : "Patient reported dirty ward conditions with substantial dust accumulation.",
      keywords: isAc ? ["ac broken", "facilities", "pediatrics ward", "overheating"] : ["dirty ward", "sanitation check", "dust allergy"],
      alertRecommended: isAc,
      alertReason: isAc ? "Broken HVAC units in critical pediatric wards require expedited facilities maintenance triage." : undefined,
      isDuplicate: false
    };
  }
  
  if (lower.includes("wheelchair") || lower.includes("disabled") || lower.includes("security") || lower.includes("guard")) {
    return {
      category: "Staff Behavior & Accessibility Barriers",
      department: "Security",
      priority: "High",
      sentiment: "Negative",
      confidenceScore: 0.958,
      summary: "Security staff allegedly barred a disabled patient on a wheelchair from OPD hallway access, violating hospital accessibility protocols.",
      keywords: ["accessibility barrier", "wheelchair", "security guard", "discrimination risk"],
      alertRecommended: true,
      alertReason: "Accessibility violations violate rights criteria and require rapid security chief audit.",
      isDuplicate: false
    };
  }

  // Fallback for custom entries
  const words = lower.split(/\s+/).filter(w => w.length > 4).slice(0, 4);
  return {
    category: "General Administrative Complaint",
    department: "Administration",
    priority: "Medium",
    sentiment: "Negative",
    confidenceScore: 0.812,
    summary: `Patient submitted a general operational complaint: "${text.length > 80 ? text.substring(0, 80) + "..." : text}"`,
    keywords: words.length > 0 ? words : ["grievance", "administrative", "operation"],
    alertRecommended: false,
    isDuplicate: false
  };
};
