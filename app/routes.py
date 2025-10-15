from flask import Blueprint, jsonify, request, current_app, send_from_directory
from datetime import datetime, timedelta
import os
import json
from app.models import db, Task, Reflection
from .daily_tasks import get_daily_task

bp = Blueprint('main', __name__)

# The root route is now handled in __init__.py

# Daily Task Route
@bp.route('/api/daily-task', methods=['GET'])
def get_daily_task_route():
    return jsonify(get_daily_task())

# Save Daily Reflection Route
@bp.route('/api/reflection', methods=['POST'])
def save_daily_reflection():
    data = request.get_json()
    try:
        reflection = Reflection(
            date=datetime.utcnow().date(),
            content=data.get('content', ''),
            answers=data.get('answers', {}),
            user_id=1  # In a real app, get from current user
        )
        db.session.add(reflection)
        db.session.commit()
        return jsonify({'status': 'success', 'message': 'Reflection saved successfully'})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400

# API Routes for Tasks
@bp.route('/api/tasks', methods=['GET'])
def get_tasks():
    # In a real app, filter by current user
    tasks = Task.query.all()
    return jsonify([task.to_dict() for task in tasks])

@bp.route('/api/tasks', methods=['POST'])
def create_task():
    data = request.get_json()
    try:
        task = Task(
            title=data['title'],
            description=data.get('description', ''),
            due_date=datetime.strptime(data['due_date'], '%Y-%m-%d').date() if data.get('due_date') else None,
            completed=data.get('completed', False),
            user_id=1  # In a real app, this would be the current user's ID
        )
        db.session.add(task)
        db.session.commit()
        return jsonify(task.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@bp.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    task = Task.query.get_or_404(task_id)
    data = request.get_json()
    
    if 'title' in data:
        task.title = data['title']
    if 'description' in data:
        task.description = data['description']
    if 'completed' in data:
        task.completed = data['completed']
    if 'due_date' in data:
        task.due_date = datetime.strptime(data['due_date'], '%Y-%m-%d').date() if data['due_date'] else None
    
    db.session.commit()
    return jsonify(task.to_dict())

@bp.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    task = Task.query.get_or_404(task_id)
    db.session.delete(task)
    db.session.commit()
    return '', 204

# API Routes for Reflections
@bp.route('/api/reflections', methods=['GET'])
def get_reflections():
    # In a real app, filter by current user
    reflections = Reflection.query.order_by(Reflection.created_at.desc()).all()
    return jsonify([reflection.to_dict() for reflection in reflections])

@bp.route('/api/reflections', methods=['POST'])
def save_user_reflection():
    data = request.get_json()
    try:
        reflection = Reflection(
            content=data['content'],
            prompt=data.get('prompt', 'Daily Reflection'),
            user_id=1,  # In a real app, this would be the current user's ID
            answers=data.get('answers', {})
        )
        db.session.add(reflection)
        db.session.commit()
        
        # Save to text file
        save_reflection_to_file(reflection)
        
        return jsonify(reflection.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

def save_reflection_to_file(reflection):
    """Save reflection to a text file in the notes directory"""
    notes_dir = current_app.config['NOTES_FOLDER']
    os.makedirs(notes_dir, exist_ok=True)
    
    # Create filename with date and topic
    date_str = datetime.utcnow().strftime('%Y-%m-%d')
    filename = f"{date_str}_reflection.txt"
    filepath = os.path.join(notes_dir, filename)
    
    # Write reflection to file
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(f"Date: {date_str}\n")
        f.write(f"Prompt: {reflection.prompt}\n\n")
        f.write(reflection.content)
    
    return filepath

# Static file serving is now handled in __init__.py
