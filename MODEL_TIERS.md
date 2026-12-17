# Model Quality Tiers

All capability placements in `src/data/tiers.ts` use three capability grades per task (`frontier`, `good_enough`, `adequate`, plus `unsuitable`):

- **`frontier`**: Satisfies `"must_stay_frontier"`, `"good_enough"`, and `"cheapest_works"`.
- **`good_enough`**: Satisfies `"good_enough"` and `"cheapest_works"`.
- **`adequate`**: Satisfies `"cheapest_works"` only.
- **`unsuitable`**: Never recommended for that task.

## Evidence & Public Sources

1. **Artificial Analysis Intelligence Index v5.0** (composite Knowledge Work, Coding, Science, General Knowledge): https://artificialanalysis.ai/ — checked 2026-12-17
2. **Chatbot Arena / LMArena Leaderboards** (human preference Elo across coding, instruction following, and general chat): https://arena.ai/ — checked 2026-12-17
3. **OpenAI Model Documentation** (`gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`): https://openai.com/api/pricing/ — checked 2026-12-17
4. **Anthropic Model Family Cards** (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`): https://claude.com/pricing — checked 2026-12-17
5. **Google Gemini 4 Model Choosing Guide** (`gemini-4-carbon`, `gemini-4-hydrogen`, `gemini-3.1-flash-lite`): https://ai.google.dev/docs/choosing-a-model — checked 2026-12-17
6. **Mistral AI Models Overview** (`mistral-large-latest`, `mistral-small-latest`, `ministral-3b-latest`): https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-17
7. **DeepSeek API Model Docs** (`deepseek-v4-pro`, `deepseek-flash`): https://api-docs.deepseek.com/ — checked 2026-12-17
8. **Groq / Meta Llama 4 & 3.x Model Specs**: https://console.groq.com/docs/models — checked 2026-12-17

## Tier Matrix by Task Type

| Model | Chat | Classification | Summarisation | Code | RAG | Agentic |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gpt-6.3-astra` | frontier | frontier | frontier | frontier | frontier | frontier |
| `gpt-6.2-sol` | frontier | frontier | frontier | good_enough | frontier | good_enough |
| `gpt-6.1-terra` | good_enough | frontier | good_enough | good_enough | good_enough | good_enough |
| `gpt-6-luna` | good_enough | good_enough | good_enough | adequate | good_enough | adequate |
| `claude-opus-5-5` | frontier | frontier | frontier | frontier | frontier | frontier |
| `claude-sonnet-5-5` | frontier | frontier | frontier | frontier | frontier | good_enough |
| `claude-haiku-5-5` | good_enough | good_enough | good_enough | adequate | good_enough | adequate |
| `gemini-4-carbon` | frontier | frontier | frontier | frontier | frontier | frontier |
| `gemini-4-hydrogen` | good_enough | frontier | frontier | good_enough | frontier | good_enough |
| `gemini-3.1-flash-lite` | good_enough | good_enough | good_enough | adequate | good_enough | adequate |
| `mistral-large-latest` | frontier | frontier | frontier | good_enough | frontier | good_enough |
| `mistral-small-latest` | good_enough | good_enough | good_enough | adequate | good_enough | adequate |
| `ministral-3b-latest` | adequate | good_enough | adequate | unsuitable | adequate | unsuitable |
| `deepseek-v4-pro` | frontier | frontier | frontier | frontier | frontier | frontier |
| `deepseek-flash` | good_enough | good_enough | good_enough | good_enough | good_enough | adequate |
| `llama-3.3-70b-versatile` | good_enough | frontier | good_enough | good_enough | good_enough | adequate |
| `llama-4-maverick-17b-128e-instruct` | good_enough | frontier | good_enough | good_enough | good_enough | good_enough |
| `llama-4-scout-17b-16e-instruct` | good_enough | good_enough | good_enough | adequate | good_enough | adequate |
| `llama-3.1-8b-instant` | adequate | good_enough | adequate | unsuitable | adequate | unsuitable |

## Where Engineering Judgment Was Used

1. **Classification vs. Code/Agentic separation**: Small models (`gpt-6-luna`, `claude-haiku-5-5`, `llama-3.1-8b-instant`, `ministral-3b-latest`) perform reliably on closed-label classification and structured JSON extraction, so they earn `good_enough` on `classification` while being capped at `adequate` or `unsuitable` on `code` and `agentic` tasks where multi-step tool failures compound.
2. **Mid-tier coding & agentic conservatism**: `gpt-6.2-sol`, `gemini-4-hydrogen`, and `mistral-large-latest` score tightly near frontier on general chat and RAG, but we place them at `good_enough` (rather than `frontier`) for multi-step `agentic` and `code` workloads so `"must_stay_frontier"` users are never silently moved off `claude-opus-5-5`, `gpt-6.3-astra`, `gemini-4-carbon`, or `deepseek-v4-pro`.
3. **Smart Routing safety rule**: Routing never sends traffic to a model below the user's chosen `qualityRequirement` for that task. Consequently, `"must_stay_frontier"` disables small-model routing ($0 routing savings), and `"cheapest_works"` downgrades 100% of traffic upfront.
