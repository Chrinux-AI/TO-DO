from datetime import datetime, date

def get_daily_task(current_date=None):
    """Return the task for the given date or today's date if none provided."""
    if current_date is None:
        current_date = date.today()
    
    # Get day of year (1-366)
    day_of_year = current_date.timetuple().tm_yday
    
    # Get the month name
    month_name = current_date.strftime("%B")
    
    # Get the day of month
    day_of_month = current_date.day
    
    # Get the day name
    day_name = current_date.strftime("%A")
    
    # Get the task for the day (this is a simplified version - you'll need to expand this)
    task = get_task_for_day(day_of_year, month_name, day_of_month, day_name)
    
    return {
        'date': current_date.strftime("%Y-%m-%d"),
        'day_of_year': day_of_year,
        'month': month_name,
        'day': day_of_month,
        'day_name': day_name,
        'task': task,
        'reflection_questions': get_reflection_questions(),
        'learning_objectives': get_learning_objectives(month_name)
    }

def get_task_for_day(day_of_year, month_name, day_of_month, day_name):
    """Return the task for the given day."""
    # This is a simplified example - you'll need to expand this with all your tasks
    tasks_by_month = {
        'January': {
            1: "Logic & Focus — Solve 1 easy algorithm (HackerRank Warmup)",
            2: "Web Basics — Build a single static webpage (HTML + CSS)",
            # ... add all January tasks
        },
        # ... add all other months
    }
    
    # Try to get the task for this day
    try:
        return tasks_by_month.get(month_name, {}).get(day_of_month, "No specific task scheduled for today.")
    except:
        return "No specific task scheduled for today."

def get_reflection_questions():
    """Return a list of reflection questions for the day."""
    questions = [
        "What was the most important thing you learned today?",
        "What challenges did you face and how did you overcome them?",
        "How can you apply what you learned today in a real-world scenario?",
        "What would you like to explore further on this topic?",
        "How do you feel about your progress today?"
    ]
    return questions

def get_learning_objectives(month):
    """Return the learning objectives for the given month."""
    objectives = {
        'January': "Foundation & Focus: Building core skills in logic, web basics, and cyber hygiene.",
        'February': "Security Awareness: Understanding basic security concepts and best practices.",
        'March': "Building Strength in Code: Enhancing coding skills with a focus on security.",
        'April': "Calm Mind, Sharp Logic: Developing problem-solving skills under pressure.",
        'May': "Systems & Commands: Mastering command line tools and system administration.",
        'June': "Network & Connection: Understanding networking fundamentals.",
        'July': "Investigation & Analysis: Learning to analyze and investigate security issues.",
        'August': "Debug & Discipline: Improving debugging skills and maintaining focus.",
        'September': "Project Building: Applying skills to build a complete project.",
        'October': "Automation & Scripting: Learning to automate tasks with scripts.",
        'November': "Review & Growth: Reflecting on progress and identifying areas for improvement.",
        'December': "Mastery & Calm: Consolidating knowledge and preparing for the next steps."
    }
    
    return objectives.get(month, "No specific learning objectives for this month.")
