import os
from datetime import datetime

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-key-123'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or \
        'sqlite:///' + os.path.join(os.path.abspath(os.path.dirname(__file__)), '..', 'instance', 'mindtrack.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    NOTES_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notes')
    os.makedirs(NOTES_FOLDER, exist_ok=True)
