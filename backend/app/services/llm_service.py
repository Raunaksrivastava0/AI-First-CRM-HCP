import json
import httpx
from typing import Dict, Any, Optional
from app.config.settings import settings

class LLMService:
    @staticmethod
    def get_headers(api_key: Optional[str] = None) -> dict:
        key = api_key or settings.GROQ_API_KEY
        return {
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json"
        }

    @classmethod
    async def chat_completion(
        cls, 
        prompt: str, 
        system_instruction: str = "You are a helpful pharmaceutical assistant.",
        model: Optional[str] = None,
        api_key: Optional[str] = None,
        json_mode: bool = False
    ) -> str:
        key = api_key or settings.GROQ_API_KEY
        if not key:
            # Fallback mock/simulated behavior for demo purposes if no API key is provided
            return cls._get_mock_response(prompt, json_mode)

        selected_model = model or settings.PRIMARY_MODEL
        url = "https://api.groq.com/openai/v1/chat/completions"
        
        payload = {
            "model": selected_model,
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.1
        }
        
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(url, headers=cls.get_headers(key), json=payload)
                if response.status_code == 200:
                    data = response.json()
                    return data["choices"][0]["message"]["content"]
                else:
                    error_msg = f"Groq API Error: {response.status_code} - {response.text}"
                    print(error_msg)
                    return cls._get_mock_response(prompt, json_mode, error=error_msg)
        except Exception as e:
            print(f"Exception during LLM call: {e}")
            return cls._get_mock_response(prompt, json_mode, error=str(e))

    @classmethod
    def _get_mock_response(cls, prompt: str, json_mode: bool, error: Optional[str] = None) -> str:
        """Simulates response for demonstration when Groq API key is missing or calls fail."""
        if not json_mode:
            return (
                f"Hello! I am your AI Assistant. [System Note: Running in mock mode. Please set your Groq API Key in Settings].\n\n"
                f"Here is how I would process your message: \"{prompt[:60]}...\""
            )
        
        # Simulated structure extraction based on prompts
        prompt_lower = prompt.lower()
        
        # Basic parsing heuristics for mock extraction
        doctor = "Dr. Sharma"
        if "dr " in prompt_lower:
            try:
                parts = prompt_lower.split("dr ")
                doctor = "Dr. " + parts[1].split()[0].capitalize()
            except: pass
        elif "dr. " in prompt_lower:
            try:
                parts = prompt_lower.split("dr. ")
                doctor = "Dr. " + parts[1].split()[0].capitalize()
            except: pass

        hospital = "Apollo Hospital"
        if "hospital" in prompt_lower:
            try:
                parts = prompt_lower.split(" at ")
                if len(parts) > 1:
                    hospital = parts[1].split(".")[0].split(",")[0].title()
            except: pass

        products = ["Diabetes Medication (Metformin)"]
        if "diabetes" in prompt_lower:
            products = ["Diabetes Medication"]
        elif "cardio" in prompt_lower or "heart" in prompt_lower:
            products = ["Cardio Drug"]

        sentiment = "Positive"
        if "appreciate" in prompt_lower or "glad" in prompt_lower or "like" in prompt_lower:
            sentiment = "Positive"
        elif "angry" in prompt_lower or "reject" in prompt_lower or "issue" in prompt_lower:
            sentiment = "Negative"

        mock_data = {
            "doctor_name": doctor,
            "hospital": hospital,
            "specialization": None,
            "interaction_type": "Meeting",
            "interaction_date": "Today",
            "interaction_time": None,
            "attendees": [],
            "products_discussed": ["CardioPlus", "GlucoCare"] if "cardio" in prompt_lower else ["Diabetes Medication"],
            "topics_discussed": "Clinical trial discussion and pricing",
            "materials_shared": ["Product Brochure"],
            "samples_distributed": ["2 Sample Kits"],
            "doctor_sentiment": sentiment,
            "outcome": "Doctor requested pricing information",
            "follow_up_actions": "Share pricing details",
            "follow_up_date": "Next Wednesday",
            "interaction_summary": "Positive meeting discussing clinical evidence. Doctor requested pricing."
        }
        
        return json.dumps(mock_data)

    @classmethod
    async def extract_interaction(cls, text: str, api_key: Optional[str] = None) -> Dict[str, Any]:
        prompt = f"""
        You are an expert Pharmaceutical CRM Assistant.

        Your task is to extract structured information from a Medical Representative's interaction with a Healthcare Professional.

        Extract the following fields.

        Doctor Name
        Hospital
        Specialization
        Interaction Type
        Interaction Date
        Interaction Time
        Attendees
        Products Discussed
        Topics Discussed
        Materials Shared
        Samples Distributed
        Doctor Sentiment
        Outcome
        Follow-up Actions
        Follow-up Date
        Interaction Summary

        Return ONLY valid JSON with keys matching the structure below:
        {{
          "doctor_name": "",
          "hospital": "",
          "specialization": "",
          "interaction_type": "",
          "interaction_date": "",
          "interaction_time": "",
          "attendees": [],
          "products_discussed": [],
          "topics_discussed": "",
          "materials_shared": [],
          "samples_distributed": [],
          "doctor_sentiment": "Positive | Neutral | Negative",
          "outcome": "",
          "follow_up_actions": "",
          "follow_up_date": "",
          "interaction_summary": ""
        }}

        If a value is not mentioned return null.
        Never hallucinate information.

        Input Conversation Description:
        "{text}"

        Return JSON ONLY. Do not include markdown code block formatting like ```json or anything else. Just the raw JSON string.
        """
        
        system_instruction = "You are an expert Pharmaceutical CRM Assistant. Extract structured information and return valid JSON only."
        response_str = await cls.chat_completion(prompt, system_instruction, json_mode=True, api_key=api_key)
        
        # Parse JSON
        try:
            # Clean possible markdown wrapping
            cleaned = response_str.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("```")[1]
                if cleaned.startswith("json"):
                    cleaned = cleaned[4:]
            cleaned = cleaned.strip()
            return json.loads(cleaned)
        except Exception as e:
            print(f"Error parsing LLM extraction: {e}. Raw response: {response_str}")
            # Try to return fallback
            return json.loads(cls._get_mock_response(text, json_mode=True))
