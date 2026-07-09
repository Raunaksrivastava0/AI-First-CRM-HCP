import json
from typing import Dict, List, Any, TypedDict, Optional
from datetime import datetime
from app.services.llm_service import LLMService
from app.tools.interaction_tools import (
    log_interaction_tool,
    edit_interaction_tool,
    search_interactions_tool,
    generate_followups_tool,
    doctor_insights_tool
)

# Define the State type
class AgentState(TypedDict):
    message: str
    history: List[Dict[str, Any]]
    intent: str
    tool_name: Optional[str]
    tool_args: Dict[str, Any]
    tool_output: Optional[str]
    extracted_data: Optional[Dict[str, Any]]
    response: str
    session_id: str

# Let's try to import langgraph. If not installed, we'll provide a lightweight 
# compatible StateGraph implementation so the code runs perfectly out of the box.
try:
    from langgraph.graph import StateGraph, END
    HAS_LANGGRAPH = True
except ImportError:
    HAS_LANGGRAPH = False
    END = "__end__"

# ----------------- NODE 1: Intent Detection -----------------
async def node_intent_detection(state: AgentState) -> Dict[str, Any]:
    message = state["message"]
    
    prompt = f"""
    Analyze the user's message and categorize it into one of the following intents:
    - log_interaction: The user wants to log a meeting or details of a meeting they had with a doctor.
    - edit_interaction: The user wants to edit or update an existing interaction.
    - search_interactions: The user wants to find, query, or search previous meetings.
    - generate_followups: The user wants recommendations or reports of upcoming follow-ups.
    - doctor_insights: The user wants analysis, summary, sentiment, or history of a specific doctor.
    - general_chat: General conversation, greeting, or unsupported requests.

    Message: "{message}"

    Return JSON ONLY with keys "intent" and "reason".
    """
    
    try:
        response = await LLMService.chat_completion(
            prompt, 
            system_instruction="You are a precise classifier. Return JSON only.",
            json_mode=True
        )
        data = json.loads(response)
        intent = data.get("intent", "general_chat")
    except Exception as e:
        print(f"Error in intent detection node: {e}")
        intent = "general_chat"
        
    return {"intent": intent}

# ----------------- NODE 2: Agent Decision -----------------
async def node_agent_decision(state: AgentState) -> Dict[str, Any]:
    intent = state["intent"]
    message = state["message"]
    
    # Decide if we need a tool and what arguments it needs
    tool_name = None
    tool_args = {}
    
    if intent == "log_interaction":
        tool_name = "log_interaction_tool"
        tool_args = {"conversation_text": message}
        
    elif intent == "edit_interaction":
        tool_name = "edit_interaction_tool"
        # Extract interaction ID and changes
        prompt = f"""
        Extract the interaction ID (integer) and the updates from the message.
        Updates can include fields like notes, summary, products, outcome, follow_up_date.
        Message: "{message}"
        Return JSON ONLY with keys "interaction_id" (int) and "updates" (dict).
        """
        try:
            res = await LLMService.chat_completion(prompt, json_mode=True)
            data = json.loads(res)
            tool_name = "edit_interaction_tool"
            tool_args = {
                "interaction_id": data.get("interaction_id", 0),
                "updates": data.get("updates", {})
            }
        except:
            tool_name = "edit_interaction_tool"
            tool_args = {"interaction_id": 0, "updates": {}}
            
    elif intent == "search_interactions":
        tool_name = "search_interactions_tool"
        prompt = f"""
        Extract search filters from the message. Filters can be: doctor_name, hospital, product, date_str (in YYYY-MM-DD format).
        Message: "{message}"
        Return JSON ONLY with keys "doctor_name" (str or null), "hospital" (str or null), "product" (str or null), "date_str" (str or null).
        """
        try:
            res = await LLMService.chat_completion(prompt, json_mode=True)
            data = json.loads(res)
            tool_args = {
                "doctor_name": data.get("doctor_name"),
                "hospital": data.get("hospital"),
                "product": data.get("product"),
                "date_str": data.get("date_str")
            }
        except:
            tool_args = {}
            
    elif intent == "generate_followups":
        tool_name = "generate_followups_tool"
        tool_args = {}
        
    elif intent == "doctor_insights":
        tool_name = "doctor_insights_tool"
        prompt = f"""
        Extract the doctor's name from this text.
        Message: "{message}"
        Return JSON ONLY with key "doctor_name" (str).
        """
        try:
            res = await LLMService.chat_completion(prompt, json_mode=True)
            data = json.loads(res)
            tool_args = {"doctor_name": data.get("doctor_name", "")}
        except:
            tool_args = {"doctor_name": ""}
            
    return {"tool_name": tool_name, "tool_args": tool_args}

# ----------------- NODE 3: Tool Selection -----------------
async def node_tool_selection(state: AgentState) -> Dict[str, Any]:
    # This node is a pass-through in terms of state, confirming selection
    return {}

# ----------------- NODE 4: Tool Execution -----------------
async def node_tool_execution(state: AgentState) -> Dict[str, Any]:
    tool_name = state["tool_name"]
    tool_args = state["tool_args"]
    tool_output = ""
    extracted_data = None
    
    if tool_name == "log_interaction_tool":
        tool_output = log_interaction_tool(tool_args.get("conversation_text", ""))
        try:
            parsed = json.loads(tool_output)
            if parsed.get("status") == "success":
                extracted_data = parsed.get("data")
        except: pass
        
    elif tool_name == "edit_interaction_tool":
        tool_output = edit_interaction_tool(
            tool_args.get("interaction_id", 0),
            tool_args.get("updates", {})
        )
        
    elif tool_name == "search_interactions_tool":
        tool_output = search_interactions_tool(
            doctor_name=tool_args.get("doctor_name"),
            hospital=tool_args.get("hospital"),
            product=tool_args.get("product"),
            date_str=tool_args.get("date_str")
        )
        
    elif tool_name == "generate_followups_tool":
        tool_output = generate_followups_tool()
        
    elif tool_name == "doctor_insights_tool":
        tool_output = doctor_insights_tool(tool_args.get("doctor_name", ""))
        
    return {"tool_output": tool_output, "extracted_data": extracted_data}

# ----------------- NODE 5: LLM Response -----------------
async def node_llm_response(state: AgentState) -> Dict[str, Any]:
    message = state["message"]
    intent = state["intent"]
    tool_name = state["tool_name"]
    tool_output = state["tool_output"]
    
    system_prompt = (
        "You are an expert Pharmaceutical CRM Assistant. You help medical representatives manage meetings and notes. "
        "Summarize tool outputs clearly. Be brief, professional, and helpful."
    )
    
    if tool_name:
        prompt = f"""
        The user said: "{message}"
        We executed the tool: {tool_name}.
        Tool Output:
        {tool_output}
        
        Generate a professional response explaining the result to the user.
        If a new interaction was logged, acknowledge it and display the details nicely.
        If follow-ups or insights were retrieved, format them in a clear bulleted layout.
        """
    else:
        prompt = f"""
        The user said: "{message}"
        Intent classified as: {intent}.
        No tools were executed.
        Respond to the user directly, answering their question or asking how you can help.
        """
        
    response = await LLMService.chat_completion(prompt, system_prompt)
    return {"response": response}


# ----------------- Graph Construction -----------------
class FallbackStateGraph:
    """A fully functional StateGraph replacement that runs graph nodes sequentially or via routers."""
    def __init__(self):
        self.nodes = {}
        self.edges = []
        
    def add_node(self, name: str, func):
        self.nodes[name] = func
        
    def add_edge(self, start: str, end: str):
        self.edges.append((start, end))
        
    async def ainvoke(self, state: Dict[str, Any]) -> Dict[str, Any]:
        current_state = state.copy()
        
        # Step 1: Intent Detection
        state_update = await self.nodes["intent_detection"](current_state)
        current_state.update(state_update)
        
        # Step 2: Agent Decision
        state_update = await self.nodes["agent_decision"](current_state)
        current_state.update(state_update)
        
        # Route logic
        if current_state.get("tool_name"):
            # Step 3: Tool Selection
            state_update = await self.nodes["tool_selection"](current_state)
            current_state.update(state_update)
            
            # Step 4: Tool Execution
            state_update = await self.nodes["tool_execution"](current_state)
            current_state.update(state_update)
            
        # Step 5: LLM Response
        state_update = await self.nodes["llm_response"](current_state)
        current_state.update(state_update)
        
        return current_state


# Compile the workflow
def create_agent_workflow():
    if HAS_LANGGRAPH:
        workflow = StateGraph(AgentState)
        
        # Add Nodes
        workflow.add_node("intent_detection", node_intent_detection)
        workflow.add_node("agent_decision", node_agent_decision)
        workflow.add_node("tool_selection", node_tool_selection)
        workflow.add_node("tool_execution", node_tool_execution)
        workflow.add_node("llm_response", node_llm_response)
        
        # Set Entry Point
        workflow.set_entry_point("intent_detection")
        
        # Define Edges
        workflow.add_edge("intent_detection", "agent_decision")
        
        # Conditional Edges from agent_decision
        def route_decision(state: AgentState):
            if state.get("tool_name"):
                return "tool_selection"
            return "llm_response"
            
        workflow.add_conditional_edges(
            "agent_decision",
            route_decision,
            {
                "tool_selection": "tool_selection",
                "llm_response": "llm_response"
            }
        )
        
        workflow.add_edge("tool_selection", "tool_execution")
        workflow.add_edge("tool_execution", "llm_response")
        workflow.add_edge("llm_response", END)
        
        return workflow.compile()
    else:
        # Fallback implementation
        workflow = FallbackStateGraph()
        workflow.add_node("intent_detection", node_intent_detection)
        workflow.add_node("agent_decision", node_agent_decision)
        workflow.add_node("tool_selection", node_tool_selection)
        workflow.add_node("tool_execution", node_tool_execution)
        workflow.add_node("llm_response", node_llm_response)
        return workflow

agent_workflow = create_agent_workflow()
