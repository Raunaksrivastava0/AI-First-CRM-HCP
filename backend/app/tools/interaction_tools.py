import json
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any
from sqlalchemy import or_, and_
from app.database.connection import SessionLocal
from app.models.interaction import Interaction
from app.services.llm_service import LLMService

def log_interaction_tool(conversation_text: str) -> str:
    """
    Extracts structured HCP interaction details from the conversation text using LLM 
    and saves the record into the database.
    """
    # Run async function in a sync wrapper or run it using an event loop helper
    import asyncio
    try:
        # Since tools run inside sync executors in LangGraph, we can run async under loop
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
        if loop.is_running():
            # If loop is already running (e.g. FastAPI handles async request), we use tasks
            import nest_asyncio
            nest_asyncio.apply()
            
        extracted = loop.run_until_complete(LLMService.extract_interaction(conversation_text))
    except Exception as e:
        print(f"Error in tool extraction: {e}")
        extracted = {
            "doctor_name": "Unknown",
            "hospital": "Unknown",
            "specialization": "Unknown",
            "products": [],
            "interaction_type": "In-person",
            "summary": "Failed to extract summary.",
            "outcome": "Failed to extract outcome.",
            "follow_up_date": None,
            "sentiment": "Neutral"
        }

    # Store in DB
    db = SessionLocal()
    try:
        # Convert date strings to date objects
        interaction_date = date.today()
        follow_up_date = None
        if extracted.get("follow_up_date"):
            try:
                follow_up_date = datetime.strptime(extracted["follow_up_date"], "%Y-%m-%d").date()
            except ValueError:
                pass
                
        db_interaction = Interaction(
            doctor_name=extracted.get("doctor_name", "Unknown"),
            hospital=extracted.get("hospital", "Unknown"),
            specialization=extracted.get("specialization", "General Medicine"),
            interaction_date=interaction_date,
            interaction_type=extracted.get("interaction_type", "In-person"),
            products=extracted.get("products", []),
            summary=extracted.get("summary", ""),
            notes=conversation_text,
            outcome=extracted.get("outcome", ""),
            sentiment=extracted.get("sentiment", "Neutral"),
            follow_up_date=follow_up_date
        )
        db.add(db_interaction)
        db.commit()
        db.refresh(db_interaction)
        
        return json.dumps({
            "status": "success",
            "message": "Successfully logged new HCP interaction",
            "id": db_interaction.id,
            "data": extracted
        })
    except Exception as e:
        db.rollback()
        return json.dumps({
            "status": "error",
            "message": f"Database save failed: {str(e)}"
        })
    finally:
        db.close()


def edit_interaction_tool(interaction_id: int, updates: Dict[str, Any]) -> str:
    """
    Modifies an existing interaction in the database. Can update notes, products, summary, outcome, follow-up, etc.
    """
    db = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return json.dumps({"status": "error", "message": f"Interaction with ID {interaction_id} not found."})
        
        for key, value in updates.items():
            if hasattr(interaction, key):
                if key in ["interaction_date", "follow_up_date"] and isinstance(value, str):
                    try:
                        value = datetime.strptime(value, "%Y-%m-%d").date()
                    except ValueError:
                        continue
                setattr(interaction, key, value)
                
        db.commit()
        db.refresh(interaction)
        return json.dumps({
            "status": "success",
            "message": f"Successfully updated interaction with ID {interaction_id}",
            "id": interaction.id
        })
    except Exception as e:
        db.rollback()
        return json.dumps({"status": "error", "message": f"Failed to edit: {str(e)}"})
    finally:
        db.close()


def search_interactions_tool(
    doctor_name: Optional[str] = None,
    hospital: Optional[str] = None,
    product: Optional[str] = None,
    date_str: Optional[str] = None
) -> str:
    """
    Searches the database for previous interactions filtering by doctor name, hospital, product, or date.
    """
    db = SessionLocal()
    try:
        query = db.query(Interaction)
        filters = []
        
        if doctor_name:
            filters.append(Interaction.doctor_name.ilike(f"%{doctor_name}%"))
        if hospital:
            filters.append(Interaction.hospital.ilike(f"%{hospital}%"))
        if date_str:
            try:
                search_date = datetime.strptime(date_str, "%Y-%m-%d").date()
                filters.append(Interaction.interaction_date == search_date)
            except ValueError:
                pass
                
        if filters:
            query = query.filter(and_(*filters))
            
        results = query.all()
        
        # Post-filter for product in JSON array if product filter is supplied
        filtered_results = []
        if product:
            for r in results:
                prods = r.products or []
                if any(product.lower() in p.lower() for p in prods):
                    filtered_results.append(r)
        else:
            filtered_results = results
            
        output = []
        for r in filtered_results:
            output.append({
                "id": r.id,
                "doctor_name": r.doctor_name,
                "hospital": r.hospital,
                "specialization": r.specialization,
                "interaction_date": r.interaction_date.strftime("%Y-%m-%d"),
                "interaction_type": r.interaction_type,
                "products": r.products,
                "summary": r.summary,
                "outcome": r.outcome,
                "sentiment": r.sentiment,
                "follow_up_date": r.follow_up_date.strftime("%Y-%m-%d") if r.follow_up_date else None
            })
            
        return json.dumps({
            "status": "success",
            "count": len(output),
            "results": output
        })
    except Exception as e:
        return json.dumps({"status": "error", "message": f"Search failed: {str(e)}"})
    finally:
        db.close()


def generate_followups_tool() -> str:
    """
    Finds interactions whose follow-up dates are approaching (within the next 7 days).
    Generates structured priority ratings and recommended follow-up reasons.
    """
    db = SessionLocal()
    try:
        today = date.today()
        upcoming = today + timedelta(days=7)
        
        # Query follow-ups in range [today, upcoming] or past due
        interactions = db.query(Interaction).filter(
            Interaction.follow_up_date.isnot(None),
            Interaction.follow_up_date <= upcoming
        ).order_by(Interaction.follow_up_date.asc()).all()
        
        recommendations = []
        for r in interactions:
            # Determine priority
            days_left = (r.follow_up_date - today).days
            if days_left < 0:
                priority = "Critical"
                reason = f"Follow-up is overdue by {-days_left} days. Doctor requested info on {', '.join(r.products)}."
            elif days_left <= 2:
                priority = "High"
                reason = f"Approaching in {days_left} days. Need to deliver pricing and trials for {', '.join(r.products)}."
            elif days_left <= 5:
                priority = "Medium"
                reason = f"Approaching in {days_left} days. Follow up on discussion details."
            else:
                priority = "Low"
                reason = f"Follow up scheduled in {days_left} days."
                
            recommendations.append({
                "id": r.id,
                "doctor_name": r.doctor_name,
                "hospital": r.hospital,
                "follow_up_date": r.follow_up_date.strftime("%Y-%m-%d"),
                "priority": priority,
                "reason": reason
            })
            
        return json.dumps({
            "status": "success",
            "count": len(recommendations),
            "recommendations": recommendations
        })
    except Exception as e:
        return json.dumps({"status": "error", "message": f"Failed to generate follow-ups: {str(e)}"})
    finally:
        db.close()


def doctor_insights_tool(doctor_name: str) -> str:
    """
    Analyzes all past interactions with a particular doctor.
    Computes sentiment trend, product frequencies, common objections, and recommends the next action.
    """
    db = SessionLocal()
    try:
        interactions = db.query(Interaction).filter(
            Interaction.doctor_name.ilike(f"%{doctor_name}%")
        ).order_by(Interaction.interaction_date.asc()).all()
        
        if not interactions:
            return json.dumps({
                "status": "success",
                "message": f"No previous interactions found for Doctor '{doctor_name}'."
            })
            
        # Analyze data
        sentiment_counts = {"Positive": 0, "Neutral": 0, "Negative": 0}
        products_discussed = {}
        objections = []
        summaries = []
        sentiment_trend = []
        
        for r in interactions:
            # Sentiment counts
            sent = r.sentiment.capitalize() if r.sentiment else "Neutral"
            if sent in sentiment_counts:
                sentiment_counts[sent] += 1
            else:
                sentiment_counts["Neutral"] += 1
                
            sentiment_trend.append({
                "date": r.interaction_date.strftime("%Y-%m-%d"),
                "sentiment": sent
            })
            
            # Products
            for p in (r.products or []):
                products_discussed[p] = products_discussed.get(p, 0) + 1
                
            # Extract objections/outcomes from outcomes/summaries
            summaries.append(r.summary)
            if "objection" in r.outcome.lower() or "hesitant" in r.outcome.lower() or "price" in r.outcome.lower():
                objections.append(r.outcome)
                
        # Overall sentiment
        total = sum(sentiment_counts.values())
        overall_sentiment = "Neutral"
        if total > 0:
            if sentiment_counts["Positive"] / total >= 0.5:
                overall_sentiment = "Positive"
            elif sentiment_counts["Negative"] / total >= 0.3:
                overall_sentiment = "Negative"
                
        # Top products
        sorted_prods = sorted(products_discussed.items(), key=lambda x: x[1], reverse=True)
        frequent_products = [p[0] for p in sorted_prods[:3]]
        
        # Recommendations
        next_action = "Schedule regular touchpoint in 30 days."
        if objections:
            next_action = f"Address concerns regarding: '{objections[-1][:60]}...'. Prepare clinical safety reports."
        elif overall_sentiment == "Positive":
            next_action = f"Present product formulary listing papers and close the prescribing commitment."
            
        # Combine summaries via brief simulation
        consolidated_summary = f"Completed {len(interactions)} meetings. Focus has primarily been on {', '.join(frequent_products)}. Doctor is generally {overall_sentiment.lower()}."
        
        return json.dumps({
            "status": "success",
            "doctor_name": doctor_name,
            "summary": consolidated_summary,
            "sentiment_trend": sentiment_trend,
            "overall_sentiment": overall_sentiment,
            "frequently_discussed_products": frequent_products,
            "common_objections": objections if objections else ["No major objections noted."],
            "next_recommended_action": next_action
        })
    except Exception as e:
        return json.dumps({"status": "error", "message": f"Failed to generate insights: {str(e)}"})
    finally:
        db.close()
