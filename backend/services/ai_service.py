import os
import json

def generate_course_quiz(course_title, lesson_title, lesson_description, num_questions=5):
    """Generate course-related quiz questions using AI"""
    
    # Check for API keys
    groq_key = os.environ.get('GROQ_API_KEY', '')
    openai_key = os.environ.get('OPENAI_API_KEY', '')
    
    prompt = f"""Generate {num_questions} multiple choice quiz questions about the lesson:
Course: {course_title}
Lesson: {lesson_title}
Description: {lesson_description}

Return ONLY a valid JSON array with this exact format:
[
  {{
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": 0
  }}
]

Where correct_answer is the index (0-3) of the correct option. Make questions educational and relevant to the lesson content."""
    
    questions = []
    
    # Try Groq API first (faster and free tier available)
    if groq_key:
        try:
            import requests
            response = requests.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers={
                    'Authorization': f'Bearer {groq_key}',
                    'Content-Type': 'application/json'
                },
                json={
                    'model': 'mixtral-8x7b-32768',
                    'messages': [
                        {'role': 'system', 'content': 'You are an educational quiz generator. Generate quiz questions and return ONLY valid JSON.'},
                        {'role': 'user', 'content': prompt}
                    ],
                    'temperature': 0.7
                },
                timeout=30
            )
            
            if response.status_code == 200:
                content = response.json()['choices'][0]['message']['content']
                # Extract JSON from response
                start = content.find('[')
                end = content.rfind(']') + 1
                if start != -1 and end != 0:
                    questions = json.loads(content[start:end])
                    if len(questions) >= num_questions:
                        return questions[:num_questions]
        except Exception as e:
            print(f"Groq API error: {e}")
    
    # Try OpenAI API
    if openai_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=openai_key)
            
            response = client.chat.completions.create(
                model='gpt-3.5-turbo',
                messages=[
                    {'role': 'system', 'content': 'You are an educational quiz generator. Generate quiz questions and return ONLY valid JSON.'},
                    {'role': 'user', 'content': prompt}
                ],
                temperature=0.7,
                max_tokens=2000
            )
            
            content = response.choices[0].message.content
            start = content.find('[')
            end = content.rfind(']') + 1
            if start != -1 and end != 0:
                questions = json.loads(content[start:end])
                if len(questions) >= num_questions:
                    return questions[:num_questions]
        except Exception as e:
            print(f"OpenAI API error: {e}")
    
    # Fallback: Generate generic questions
    if not questions:
        questions = generate_fallback_quiz(course_title, lesson_title)
    
    return questions

def generate_logical_questions(num_questions=5):
    """Generate logical thinking / reasoning questions"""
    
    groq_key = os.environ.get('GROQ_API_KEY', '')
    openai_key = os.environ.get('OPENAI_API_KEY', '')
    
    prompt = f"""Generate {num_questions} logical reasoning questions or pattern recognition puzzles.

Include different types:
- Number sequences (find the pattern)
- Word puzzles
- Quick mental math
- Logic puzzles

Return ONLY a valid JSON array with this exact format:
[
  {{
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": 0
  }}
]

Where correct_answer is the index (0-3) of the correct option. Make them challenging but solvable."""

    questions = []
    
    if groq_key:
        try:
            import requests
            response = requests.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers={
                    'Authorization': f'Bearer {groq_key}',
                    'Content-Type': 'application/json'
                },
                json={
                    'model': 'mixtral-8x7b-32768',
                    'messages': [
                        {'role': 'system', 'content': 'You are a logical puzzle generator. Generate questions and return ONLY valid JSON.'},
                        {'role': 'user', 'content': prompt}
                    ],
                    'temperature': 0.7
                },
                timeout=30
            )
            
            if response.status_code == 200:
                content = response.json()['choices'][0]['message']['content']
                start = content.find('[')
                end = content.rfind(']') + 1
                if start != -1 and end != 0:
                    questions = json.loads(content[start:end])
                    if len(questions) >= num_questions:
                        return questions[:num_questions]
        except Exception as e:
            print(f"Groq API error: {e}")
    
    if openai_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=openai_key)
            
            response = client.chat.completions.create(
                model='gpt-3.5-turbo',
                messages=[
                    {'role': 'system', 'content': 'You are a logical puzzle generator. Generate questions and return ONLY valid JSON.'},
                    {'role': 'user', 'content': prompt}
                ],
                temperature=0.7,
                max_tokens=2000
            )
            
            content = response.choices[0].message.content
            start = content.find('[')
            end = content.rfind(']') + 1
            if start != -1 and end != 0:
                questions = json.loads(content[start:end])
                if len(questions) >= num_questions:
                    return questions[:num_questions]
        except Exception as e:
            print(f"OpenAI API error: {e}")
    
    if not questions:
        questions = generate_fallback_logical_questions()
    
    return questions

def generate_fallback_quiz(course_title, lesson_title):
    """Generate basic fallback quiz questions"""
    return [
        {
            "question": f"What is the main topic covered in '{lesson_title}'?",
            "options": [
                f"The fundamentals of {course_title}",
                "Advanced physics concepts",
                "World history",
                "Art appreciation"
            ],
            "correct_answer": 0
        },
        {
            "question": "Which of the following best describes the lesson content?",
            "options": [
                "Practical applications",
                "Fictional stories",
                "Random facts",
                "Unrelated topics"
            ],
            "correct_answer": 0
        },
        {
            "question": "What is an important concept to remember from this lesson?",
            "options": [
                "Key principles and definitions",
                "Nothing important",
                "How to ignore the content",
                "Unrelated information"
            ],
            "correct_answer": 0
        },
        {
            "question": "How should you apply what you learned?",
            "options": [
                "In real-world scenarios",
                "By forgetting it",
                "By avoiding practice",
                "Ignoring the content"
            ],
            "correct_answer": 0
        },
        {
            "question": "What is the next step after completing this lesson?",
            "options": [
                "Practice and review",
                "Stop learning",
                "Ignore the material",
                "Give up"
            ],
            "correct_answer": 0
        }
    ]

def generate_fallback_logical_questions():
    """Generate fallback logical questions"""
    return [
        {
            "question": "What is the next number in the sequence: 2, 4, 6, 8, ?",
            "options": ["10", "9", "11", "12"],
            "correct_answer": 0
        },
        {
            "question": "What is 15 + 27?",
            "options": ["42", "40", "45", "38"],
            "correct_answer": 0
        },
        {
            "question": "Which number comes next: 1, 1, 2, 3, 5, 8, ?",
            "options": ["13", "11", "15", "9"],
            "correct_answer": 0
        },
        {
            "question": "What is 8 × 7?",
            "options": ["56", "54", "58", "52"],
            "correct_answer": 0
        },
        {
            "question": "Complete the pattern: 3, 6, 9, 12, ?",
            "options": ["15", "14", "16", "13"],
            "correct_answer": 0
        }
    ]
