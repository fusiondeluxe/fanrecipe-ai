# Fanrecipe

A Node.js application that uses the OpenRouter API.

## Setup

1. Clone this repository
2. Install dependencies:
   ```
   npm install
   ```
3. Create a `.env` file in the root directory (copy from `.env.example`)
4. Add your OpenRouter API key and model name to the `.env` file

## Environment Variables

- `OPENROUTER_API_KEY`: Your OpenRouter API key
- `MODEL_NAME`: The model to use (default: meta-llama/llama-3.2-3b-instruct)

## Running the Application

```bash
npm start
```

## Security Note

The `.env` file contains sensitive API credentials and is excluded from version control. Never commit the `.env` file to your repository.