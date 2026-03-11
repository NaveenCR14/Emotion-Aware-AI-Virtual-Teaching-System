#!/bin/bash
# Run script for EmoLearn application

cd /workspace/project/Emotion-Aware-AI-Virtual-Teaching-System

export PYTHONPATH=/workspace/project/Emotion-Aware-AI-Virtual-Teaching-System:$PYTHONPATH

python backend/app.py
