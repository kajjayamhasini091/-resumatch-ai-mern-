"""Curated technical skill taxonomy, aliases, categories, and career role benchmarks."""

import re

# Canonical skill -> metadata & synonyms
SKILL_TAXONOMY: dict[str, dict] = {
    "Python": {
        "category": "Languages",
        "aliases": ["python", "python3", "py"],
    },
    "Java": {
        "category": "Languages",
        "aliases": ["java", "java 17", "java 11", "core java"],
    },
    "JavaScript": {
        "category": "Languages",
        "aliases": ["javascript", "js", "ecmascript", "es6"],
    },
    "TypeScript": {
        "category": "Languages",
        "aliases": ["typescript", "ts"],
    },
    "C++": {
        "category": "Languages",
        "aliases": ["c++", "cpp"],
    },
    "SQL": {
        "category": "Databases",
        "aliases": ["sql", "mysql", "postgresql", "postgres", "sqlite", "tsql", "pl/sql"],
    },
    "NoSQL": {
        "category": "Databases",
        "aliases": ["nosql", "mongodb", "dynamodb", "redis", "firestore"],
    },
    "HTML/CSS": {
        "category": "Frontend",
        "aliases": ["html", "css", "html5", "css3", "tailwind", "tailwind css", "bootstrap"],
    },
    "React": {
        "category": "Frontend",
        "aliases": ["react", "react.js", "reactjs", "next.js", "nextjs"],
    },
    "Node.js": {
        "category": "Backend",
        "aliases": ["node", "node.js", "nodejs", "express", "express.js"],
    },
    "FastAPI": {
        "category": "Backend",
        "aliases": ["fastapi", "flask", "django"],
    },
    "Spring Boot": {
        "category": "Backend",
        "aliases": ["spring boot", "spring", "spring security", "hibernate", "jpa"],
    },
    "REST APIs": {
        "category": "Backend",
        "aliases": ["rest", "rest api", "rest apis", "restful", "graphql", "api design"],
    },
    "NumPy": {
        "category": "Data & ML",
        "aliases": ["numpy"],
    },
    "Pandas": {
        "category": "Data & ML",
        "aliases": ["pandas"],
    },
    "Machine Learning": {
        "category": "AI / ML",
        "aliases": [
            "machine learning",
            "ml",
            "scikit-learn",
            "sklearn",
            "xgboost",
            "supervised learning",
            "classification",
            "regression",
        ],
    },
    "Deep Learning": {
        "category": "AI / ML",
        "aliases": [
            "deep learning",
            "pytorch",
            "tensorflow",
            "keras",
            "neural network",
            "neural networks",
            "cnn",
            "lstm",
            "transformers",
        ],
    },
    "NLP & LLMs": {
        "category": "AI / ML",
        "aliases": [
            "nlp",
            "natural language processing",
            "llm",
            "llms",
            "hugging face",
            "huggingface",
            "langchain",
            "rag",
            "spacy",
            "ollama",
        ],
    },
    "Model Deployment": {
        "category": "AI / ML",
        "aliases": [
            "model deployment",
            "streamlit",
            "gradio",
            "mlops",
            "model serving",
            "inference api",
        ],
    },
    "Data Visualization": {
        "category": "Data & ML",
        "aliases": [
            "data visualization",
            "matplotlib",
            "seaborn",
            "plotly",
            "power bi",
            "tableau",
        ],
    },
    "Statistics": {
        "category": "Data & ML",
        "aliases": ["statistics", "probability", "hypothesis testing", "a/b testing"],
    },
    "Git & GitHub": {
        "category": "Tools & DevOps",
        "aliases": ["git", "github", "git & github", "gitlab", "version control"],
    },
    "Docker": {
        "category": "Tools & DevOps",
        "aliases": ["docker", "containers", "containerization", "docker compose"],
    },
    "Cloud Fundamentals": {
        "category": "Cloud & Security",
        "aliases": [
            "cloud",
            "aws",
            "azure",
            "gcp",
            "google cloud",
            "ec2",
            "s3",
            "lambda",
            "cloud computing",
        ],
    },
    "Linux": {
        "category": "Tools & DevOps",
        "aliases": ["linux", "bash", "shell scripting", "ubuntu"],
    },
    "CI/CD & Testing": {
        "category": "Tools & DevOps",
        "aliases": ["ci/cd", "github actions", "pytest", "junit", "unit testing", "jest"],
    },
    "Cybersecurity": {
        "category": "Cloud & Security",
        "aliases": [
            "cybersecurity",
            "owasp",
            "network security",
            "penetration testing",
            "siem",
            "authentication",
            "jwt",
        ],
    },
    "Data Structures & Algorithms": {
        "category": "Core CS",
        "aliases": [
            "dsa",
            "data structures",
            "algorithms",
            "data structures & algorithms",
            "problem solving",
            "leetcode",
        ],
    },
}

# Build reverse lookup alias -> canonical name
ALIAS_TO_CANONICAL: dict[str, str] = {}
for canonical, meta in SKILL_TAXONOMY.items():
    ALIAS_TO_CANONICAL[canonical.lower()] = canonical
    for alias in meta["aliases"]:
        ALIAS_TO_CANONICAL[alias.lower()] = canonical


CAREER_BENCHMARKS: dict[str, list[str]] = {
    "AI/ML": [
        "Python",
        "SQL",
        "NumPy",
        "Pandas",
        "Machine Learning",
        "Deep Learning",
        "NLP & LLMs",
        "Model Deployment",
        "Git & GitHub",
        "Cloud Fundamentals",
    ],
    "Software Development": [
        "Python",
        "Java",
        "Data Structures & Algorithms",
        "SQL",
        "REST APIs",
        "Git & GitHub",
        "Docker",
        "CI/CD & Testing",
        "Cloud Fundamentals",
    ],
    "Web Development": [
        "HTML/CSS",
        "JavaScript",
        "TypeScript",
        "React",
        "Node.js",
        "REST APIs",
        "SQL",
        "Git & GitHub",
        "CI/CD & Testing",
    ],
    "Data Analytics": [
        "Python",
        "SQL",
        "Pandas",
        "NumPy",
        "Data Visualization",
        "Statistics",
        "Git & GitHub",
        "Cloud Fundamentals",
    ],
    "Cloud Computing": [
        "Cloud Fundamentals",
        "Linux",
        "Docker",
        "Python",
        "CI/CD & Testing",
        "Git & GitHub",
        "REST APIs",
        "SQL",
    ],
    "Cybersecurity": [
        "Cybersecurity",
        "Linux",
        "Python",
        "Cloud Fundamentals",
        "SQL",
        "REST APIs",
        "Git & GitHub",
    ],
}

SAMPLE_JOB_DESCRIPTIONS: list[dict] = [
    {
        "title": "AI / ML Intern",
        "company": "NeuralStack Labs",
        "category": "AI/ML",
        "raw_text": (
            "We are looking for an AI / ML Intern to help build, evaluate, and deploy predictive "
            "machine learning and NLP pipelines.\n\n"
            "Required Skills:\n"
            "- Strong Python programming with NumPy, Pandas, and scikit-learn.\n"
            "- SQL querying experience for extracting and joining training datasets.\n"
            "- Experience building Machine Learning models and deploying at least one demo via Streamlit, FastAPI, or Gradio.\n"
            "- Familiarity with Git & GitHub version control and clean README documentation.\n\n"
            "Good to have:\n"
            "- Deep Learning (PyTorch or TensorFlow), Hugging Face Transformers, or Cloud Fundamentals (AWS/Azure).\n"
            "- Clear communication of model accuracy, latency, and business impact."
        ),
    },
    {
        "title": "Associate Software Engineer (Backend / Full-Stack)",
        "company": "CloudBridge Systems",
        "category": "Software Development",
        "raw_text": (
            "Join our core product team as an Associate Software Engineer building scalable web APIs.\n\n"
            "Must-Have Requirements:\n"
            "- Proficiency in Python, Java, or TypeScript and strong Data Structures & Algorithms.\n"
            "- Experience designing REST APIs with FastAPI, Spring Boot, or Node.js.\n"
            "- Relational database design and SQL queries (PostgreSQL/MySQL).\n"
            "- Git & GitHub workflow and unit testing (pytest/JUnit).\n\n"
            "Nice to have:\n"
            "- React frontend experience, Docker containers, CI/CD with GitHub Actions, and AWS fundamentals."
        ),
    },
    {
        "title": "Junior Data Analyst",
        "company": "MetricPulse Analytics",
        "category": "Data Analytics",
        "raw_text": (
            "Seeking a detail-oriented Junior Data Analyst to transform raw business data into actionable insights.\n\n"
            "Required:\n"
            "- Intermediate to strong SQL (joins, aggregations, subqueries, window functions).\n"
            "- Python data cleaning and manipulation using Pandas and NumPy.\n"
            "- Data Visualization using Matplotlib, Seaborn, Power BI, or Tableau.\n"
            "- Foundational Statistics and clear written storytelling.\n\n"
            "Bonus:\n"
            "- GitHub portfolio of data projects and introductory Cloud data warehousing."
        ),
    },
    {
        "title": "Frontend & React Developer (Fresher)",
        "company": "PixelCraft Interactive",
        "category": "Web Development",
        "raw_text": (
            "Build responsive, accessible web applications using modern frontend tooling.\n\n"
            "Required Skills:\n"
            "- HTML/CSS (Tailwind CSS, Flexbox, Grid) and modern JavaScript / TypeScript.\n"
            "- Component architecture in React and integrating REST APIs.\n"
            "- Git & GitHub collaboration and automated UI/unit testing.\n\n"
            "Preferred:\n"
            "- Node.js backend basics, PostgreSQL/SQL exposure, and Docker."
        ),
    },
]


def normalize_skill(raw_skill: str) -> str:
    """Normalize a raw skill string to its canonical taxonomy name if recognized."""
    cleaned = raw_skill.strip()
    if not cleaned:
        return ""
    low = cleaned.lower()
    if low in ALIAS_TO_CANONICAL:
        return ALIAS_TO_CANONICAL[low]
    return cleaned


def extract_skills_from_text(text: str) -> list[str]:
    """Detect all canonical skills appearing inside free text with word-boundary safety."""
    if not text:
        return []
    low = text.lower()
    found: list[str] = []
    seen: set[str] = set()
    for canonical, meta in SKILL_TAXONOMY.items():
        candidates = [canonical.lower(), *meta["aliases"]]
        for term in candidates:
            # Handle special characters like c++, html/css, node.js safely
            escaped = re.escape(term)
            pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
            if re.search(pattern, low):
                if canonical not in seen:
                    seen.add(canonical)
                    found.append(canonical)
                break
    return found


def skill_category(skill_name: str) -> str:
    canon = normalize_skill(skill_name)
    if canon in SKILL_TAXONOMY:
        return SKILL_TAXONOMY[canon]["category"]
    return "Technical"
