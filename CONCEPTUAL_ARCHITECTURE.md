# ClinicalFlow | HCP AI-First CRM Conceptual Architecture

This document describes the design philosophy, agentic state management, and tool specifications of the AI-first Healthcare Professional (HCP) CRM module, written from the perspective of a life sciences field representative expert.

---

## 1. The Role of the LangGraph Agent in HCP Interactions

In a traditional CRM, medical representatives are burdened with administrative data entry. After a busy day of clinical meetings, reps must manually fill in form fields for each doctor, specifying products discussed, follow-up dates, outcomes, and doctor objections. This results in poor data compliance, sparse notes, and lost opportunities.

An **AI-First CRM** flips this paradigm. The representative simply speaks or types a summary of their meeting in natural language (e.g., *"Met Dr. Sharma at Apollo, discussed Metformin, he asked about pricing, follow up next Tuesday"*). 

The **LangGraph Agent** acts as an active cognitive middleware that handles this input using a stateful routing graph:
1. **Context & Message Processing**: Receives the representative's natural dialogue transcript and maintains conversational context.
2. **Intent Classification**: Evaluates the representative's query to understand the operational goal (e.g., logging a meeting, querying previous interactions, checking follow-ups, or retrieving doctor analytics).
3. **Dynamic State-Based Routing**: Rather than relying on simple linear LLM calls, the agent operates a **StateGraph**. The graph manages execution steps as states:
   - It decides whether a database tool is required.
   - If a tool is selected, it extracts parameters from the conversational state, invokes the tool against the PostgreSQL database, updates the state with the tool's results, and routes back to the response generator.
   - If no tool is needed, it defaults to a conversational response.
4. **Clinical Decision Support**: Provides real-time insights during conversation, reminding reps of previous objections, doctor sentiment, and overdue follow-up tasks.

---

## 2. The Five (5) LangGraph Sales Agent Tools

To support field representatives in their daily sales activities, the LangGraph agent has direct access to five custom tools:

### Tool 1: Log Interaction (Mandatory)
* **Purpose**: Automates the structured logging of meetings from natural conversation.
* **Mechanism**:
  - Receives the conversation text from the agent state.
  - Sends the raw log to the LLM (`gemma2-9b-it`) using a strict extraction prompt to isolate entities: Doctor Name, Hospital, Specialization, Discussed Products, Meeting Type, Sentiment, Executive Summary, Outcome, and Next Follow-up Date.
  - Returns a structured JSON payload.
  - Connects to the database and commits a new record to the `interactions` table.
* **Clinical Utility**: Eliminates manual form filling. The rep can dictate the notes on their mobile device while walking between clinics, and the tool creates a structured log immediately.

### Tool 2: Edit Interaction (Mandatory)
* **Purpose**: Modifies existing interaction history entries.
* **Mechanism**:
  - Identifies the target record's unique ID and the fields to modify (such as changing the follow-up date, updating product interest lists, or adding details to the outcome).
  - Validates and parses parameters (e.g. converting date strings to SQL date objects).
  - Executes a database update query on the specific `interactions` row and commits the transaction.
* **Clinical Utility**: HCP requests change rapidly. If a doctor cancels a follow-up or requests a different product brochure, the representative can adjust the scheduled action simply by saying *"Change my next meeting with Dr. Sharma to next Friday."*

### Tool 3: Search Previous Interactions
* **Purpose**: Queries historical logs.
* **Mechanism**:
  - Searches database columns using case-insensitive SQL matching (`ilike`) on Doctor Name, Hospital, or Date.
  - Filters discussed products within JSON arrays.
  - Returns a formatted summary of matching records.
* **Clinical Utility**: Enables the representative to quickly retrieve past meeting outcomes before entering a doctor's clinic, ensuring they remember what was discussed in the last cycle.

### Tool 4: Generate Follow-up Recommendations
* **Purpose**: Prioritizes approaching relationship touchpoints.
* **Mechanism**:
  - Scans the database for interactions with future follow-up dates (within 14 days) or overdue follow-ups.
  - Evaluates the urgency based on remaining days, automatically classifying priority ratings:
    - **Critical**: Follow-ups that are past due.
    - **High**: Follow-ups due within 48 hours.
    - **Medium / Low**: Scheduled touchpoints in the coming week.
  - Formulates a clinical task list showing Doctor Name, Hospital, Follow-up date, priority badge, and the reasons for following up (e.g. *"Deliver safety brochure on oncology drug"*).
* **Clinical Utility**: Prevents critical commitments from slipping through the cracks, optimizing the representative's daily travel route.

### Tool 5: Doctor Insights
* **Purpose**: Aggregates relationship analytics.
* **Mechanism**:
  - Queries all historical logs matching a specific doctor's name.
  - Computes aggregated analytics:
    - **Overall Sentiment**: Assesses whether the physician's general stance is positive, neutral, or negative.
    - **Product Frequencies**: Counts which products are discussed most often.
    - **Common Objections**: Collates feedback tags related to pricing, safety trials, or formulary access.
    - **Next Recommended Action**: Uses a rule-based engine to propose clinical safety briefs or closing strategies.
* **Clinical Utility**: Provides the sales manager and representative with a dashboard profile of the physician's prescribing preferences, safety objections, and relationship timeline.

---

## 3. Clinical & Life Sciences Rationale

Medical representatives operate in a highly regulated, fast-paced clinical environment. Traditional CRMs fail because they treat medical logging like general retail sales tracking.

ClinicalFlow addresses this by providing:
1. **Compliance through Simplicity**: Conversational logging leads to richer, more frequent data entries because reps can complete their logs in seconds.
2. **Objection Profiling**: By extracting and aggregating objections (pricing concerns, safety trial validations) across multiple meetings, product managers can spot safety trends and equip representatives with appropriate clinical brochures.
3. **Contextual Interactions**: Armed with sentiment trends and next recommended actions, reps can enter meetings with highly relevant clinical data, transforming them into trusted partners for the healthcare providers.
