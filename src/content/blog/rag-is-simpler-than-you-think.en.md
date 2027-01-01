---
title: RAG Is Simpler Than You Think
subtitle: Original English Edition
badge: Engineering · Modern RAG & Retrieval Architecture
author: Rafael (Lighthouse Newsletter)
sourceUrl: https://www.lighthousenewsletter.com/p/rag-is-simpler-than-you-think
date: 2026-06-10T21:53:00+08:00
updated: 2027-01-01T17:55:00+08:00
---

Nowadays, most people seem to over-engineer their Retrieval Augmented Generation (RAG) stack. They jump straight to embeddings, vector databases, and reranking pipelines. Meanwhile, their users just want to find the doc that says *"How to reset my password."*

In engineering, there's always the right tool for the right problem. In AI Retrieval Systems it's not different.

## Decision Factors

Before we dive into recipes, let's establish when you should use each approach. The key factors are:

1. **Data Freshness Requirements** – Real-time updates (news, social media) favor approaches with easy re-indexing. Daily or weekly updates work well with hybrid approaches. A stable corpus (monthly or quarterly updates) makes pre-embedding sensible.
2. **Corpus Characteristics** – High churn (more than 10% changes daily) means you should avoid full pre-embedding. Stable documents work fine with pre-embedding. Long-tail distribution (90% never accessed) means on-the-fly wins.
3. **Query Patterns** – Keyword-heavy queries should start with full-text search. Semantic or conversational queries benefit from embeddings. Mixed patterns need hybrid approaches.
4. **Scale & Performance** – Less than 1,000 queries per day means simple approaches are sufficient. 1K to 10K queries per day requires selective optimization. More than 10K queries per day justifies full optimization.
5. **Team Capabilities** – No ML expertise means stay with full-text plus query rewriting. Some ML experience makes hybrid search manageable. Having an ML team available makes advanced approaches viable.

Now, let's look at the recipe book.

## Recipe 1: The MVP – Full-Text Search Only

**What it is:** Good old BM25. Elasticsearch. Postgres full-text search. The stuff that existed before *"embedding"* became a verb.

**When to use:** You're just starting out. Your users write keyword-style queries (*"pandas merge dataframe"*). Exact matches matter (*"invoice #12345"*). You want zero ML complexity. Your corpus has proprietary terminology (more on this later).

**Pros:** Zero API costs. Fast (under 10ms). Easy to debug (you can see exactly why a document matched). Surprisingly effective (handles many use cases). **No chunking strategy needed** – works with full documents. **No evaluation complexity** – easy to test and validate. No model deprecation risk (BM25 doesn't change).

**Cons:** Misses synonyms ("car" vs "automobile"). Fails on semantic queries ("How do I...?"). Can't understand intent beyond keywords.

In my experience, this handles a significant portion of use cases. Don't skip this step. You might be surprised how far you can get.

When you jump straight to embeddings, you immediately face questions like: What chunk size? (512 tokens? 1024?) What overlap? (50 tokens? 100?) Semantic chunking or fixed-size? How do I evaluate if my chunking is good? With full-text search, you skip all of this. Your documents are your documents. Search just works.

## Recipe 2: Agentic Query Rewriting

**What it is:** Use an LLM to transform messy user queries into clean keyword searches.

**The insight:** Most "semantic search" problems are actually *query formulation* problems.

**When to use:** Users ask questions conversationally. Vocabulary mismatch (users say "fix bugs", docs say "debugging"). You have internal jargon (your framework called "Atlas"). You want flexibility to iterate quickly on query strategies.

**Cost:** ~\$0.001 per query (using GPT-4o-mini for query rewriting).

**The magic:** An LLM can remove stopwords (*"how do I"* becomes nothing). It can add synonyms (*"car"* becomes *"car automobile vehicle"*). It can translate domain terms (*"speed up code"* becomes *"optimize performance"*). It can decompose complex queries (*"read CSV and plot"* becomes `["read CSV", "plot data"]`). It can learn from your glossary via the system prompt.

**Why this is more flexible than embeddings:** With embeddings, if results aren't good, you need to adjust your chunking strategy, re-embed the entire corpus, run regression tests on your eval set, and hope it improved. With query rewriting, you adjust the system prompt and test immediately.

### Multi-turn agentic rewriting

Even better, you can create a loop:

```python
def agentic_search(query, max_iterations=3):
    for i in range(max_iterations):
        # Rewrite query
        optimized = query_rewriter.rewrite(query, iteration=i)
        
        # Search
        results = bm25_search(optimized)
        
        # Evaluate quality
        quality = evaluate_results(results, query)
        
        if quality > threshold:
            return results
        
        # Agent learns and tries again
        query = refine_based_on_feedback(query, results, quality)
    
    return results
```

The agent can iterate, learn, and adapt – all without re-embedding anything.

### Example: The Proprietary Terminology Problem

Say your company has a Python framework called "Atlas." If you use general-purpose embeddings:

```text
General embedding model (trained on internet):
"Atlas" = [vectors pointing toward: Greek mythology, maps, geography]
Your actual Atlas docs = [vectors about data processing]
Similarity score: 0.15 (terrible!)
```

The model has no idea your "Atlas" exists. It falls back to what it learned in training. But with query rewriting:

```python
system_prompt = """
Domain-specific terms (NEVER modify these, use as exact keywords):
  - Atlas: our internal data processing framework
  - Mercury: our messaging system
  - Zeus: our auth service

Preserve these terms exactly and optimize the rest of the query.
"""

# User: "How do I use Atlas for batch jobs?"
# Agent: "Atlas batch jobs data processing pipeline"
# BM25: Perfect match on "Atlas" ✓
```

For proprietary terms, exact keyword matching beats semantic understanding.

## Recipe 3: Hybrid Search (Sparse + Dense Reranking)

**What it is:** Use BM25 to get candidates (top 50–100), then rerank with embeddings (top 10).

**Why this works:** BM25 is fast and great at keyword matching. Embeddings are good at semantic understanding. Together, they cover each other's weaknesses.

**When to use:** Users ask semantic questions (*"find alternatives to X"*). BM25 plus query rewriting alone isn't cutting it (you have data proving this). You can tolerate 100–500ms latency. Your corpus is relatively stable (not changing every minute).

**Cost considerations:** Let's do the math with current pricing (OpenAI `text-embedding-3-small` at \$0.02 per 1M tokens):
- Embedding 50 docs per query (avg 500 tokens each) = 25,000 tokens.
- Cost: 25,000 × \$0.00002 = ~\$0.0005 per query. At 1,000 queries/day × 30 days = ~\$15/month.

Actually pretty reasonable. But there's a catch: **latency**. Embedding 50 documents on-the-fly adds 200–500ms per query. That is where the real trade-off lives – not cost, but speed.

**The chunking problem returns:** When you introduce embeddings, you need to decide how to chunk your documents, choose chunk size and overlap, and handle chunks that span important context. This adds complexity that pure full-text search avoids.

## Recipe 4: On-The-Fly Embedding (The Fresh Data Play)

**The insight:** If your data changes frequently, why pay to re-embed everything?

**When to use:** **High document churn** (more than 10% of docs updated daily). **Real-time content** (news, social media, live updates). You're **experimenting with embedding models** (no re-indexing needed). **Data freshness is critical**. Small K for reranking (20–50 docs).

```text
On-the-fly / online (1000 queries/day, 50 docs/query):
- Embedding cost: ~$15/month (ongoing)
- Storage: $0 (just store text)
- Latency: 200-500ms per query
- Freshness: Perfect (always current)
- Model switching: Easy (just change the API call)
```

**Model deprecation:** Embedding models get deprecated. OpenAI deprecated `text-embedding-ada-002` in favor of `text-embedding-3`. If you pre-embedded 10 million documents with the old model, you have to re-embed all 10 million documents, update your vector database, run regression tests, validate quality, and handle cutover. **With on-the-fly embedding**, you literally just change one line of code. Done.

**Downside:** Latency (200–500ms per query). Only viable when K is small (20–50 docs) and freshness matters more than speed.

## Recipe 5: Pre-Embedding with Hot/Cold Tiers

**What it is:** Pre-embed frequently accessed documents ("hot tier"), embed rarely-accessed documents on-the-fly ("cold tier").

**The insight:** Access patterns follow a Pareto distribution. 20% of docs get 80% of traffic.

```python
access_counts = Counter()

def adaptive_search(query):
    # BM25 to get candidates
    candidates = bm25_search(query, top_k=100)
    
    # Separate hot and cold
    hot = [d for d in candidates if d.id in hot_tier]
    cold = [d for d in candidates if d.id not in hot_tier]
    
    # Hot docs: use pre-computed embeddings (fast)
    hot_scores = vector_db.similarity_search(query_emb, hot)
    
    # Cold docs: embed on-the-fly (slower, but rare)
    cold_scores = embed_and_score(cold, query_emb)
    
    return merge_and_rank(hot_scores, cold_scores)

# Periodically promote frequently accessed docs to hot tier
def update_tiers_weekly():
    frequently_accessed = [doc_id for doc_id, count 
                          in access_counts.items() 
                          if count > threshold]
    newly_hot = set(frequently_accessed) - set(hot_tier)
    embed_and_index(newly_hot)
```

**When to use:** Clear access patterns (some docs are accessed way more than others). Medium-to-large corpus (more than 100K documents). Mix of stable and changing content. Need good latency for common queries. Want to minimize re-embedding on model updates.

**Benefits:** Fast for 80% of queries (hit pre-embedded cache). Fresh for rarely-accessed docs. Only re-embed hot tier when switching models (20% of corpus). Adapts to changing access patterns. Best latency/cost/flexibility trade-off.

**The model update story:**

```text
Full pre-embedding: Re-embed 1M docs × $0.01 = $10,000 + downtime
Hot/cold tiers:     Re-embed 200K docs × $0.01 = $2,000 + minimal downtime
On-the-fly:         Change one line of code = $0 + zero downtime
```

## Recipe 6: Full Pre-Embedding (The Scale Play)

**What it is:** Embed everything upfront. Store in a vector database. Search with ANN (approximate nearest neighbors).

**When to use:** Very high query volume (> 10K queries/day). Need under 50ms latency. **Very stable corpus** (under 5% churn per month). Broad access pattern (no long tail). You have an ML team to manage infrastructure.

```text
Pre-embedding (1M docs):
- One-time embedding: 1M docs × 500 tokens × $0.00002 = $10
- Storage: 1M × 1536 dims × 4 bytes = 6GB (~$10-30/month)
- Search latency: under 50ms (blazing fast!)
- Freshness: Only as fresh as last re-index
```

**When NOT to use:** Documents change frequently (> 10% per week), you're experimenting with embedding models, low query volume (< 1K queries/day), or you haven't tried simpler approaches first.

**The model deprecation nightmare:** This is where full pre-embedding hurts the most. When you need to switch models, you face **downtime** (your search is degraded while re-embedding), **compute cost** (re-embedding millions of documents), **testing burden** (full regression test suite on new embeddings), **chunking reevaluation** (maybe the new model works better with different chunk sizes?), and **risk** (what if the new model is worse for your domain?).

> *This is overkill for most systems. I've seen teams spend months optimizing their vector database setup when query rewriting would have solved 90% of their problems.*

But if you're Pinterest, Shopify, or handling massive scale with a stable corpus, this is where you end up.

## The Multi-Intent Query Problem

We've been discussing single-intent queries: *"How do I merge dataframes?"*

But real users ask stuff like: **"How do I read a CSV file, clean missing data, and plot the results?"**

That's three separate intents. Searching for this as one query is like trying to find a restaurant that serves pizza, sushi, and tacos. Modern agentic RAG systems (Perplexity, ChatGPT search) handle this in three steps:

1. **Query Understanding Agent** breaks the query down:

```json
{
  "query_type": "complex",
  "sub_queries": [
    "pandas read csv file",
    "pandas clean missing data",
    "matplotlib plot dataframe"
  ],
  "dependencies": ["read > clean > plot"]
}
```

2. **Parallel Adaptive Processing** routes each sub-query optimally:

```text
Sub-query 1 (simple):   "pandas read csv"          -> Stopwords + lemma + BM25 ($0, 15ms)
Sub-query 2 (moderate): "pandas clean missing data" -> Synonym expansion + BM25 ($0, 20ms)
Sub-query 3 (complex):  "matplotlib plot dataframe" -> LLM rewrite + Multi-search ($0.001, 250ms)

Total (parallel): $0.002, 250ms (not 285ms!)
```

3. **Synthesize** results into a coherent answer:

```text
Here's a complete workflow:

1. Reading CSV Files
   [relevant docs from sub-query 1]

2. Cleaning Missing Data
   [relevant docs from sub-query 2]

3. Plotting Results
   [relevant docs from sub-query 3]

[Code example combining all three steps]
```

**Why this works:** Each sub-query is focused and precise, leading to better retrieval. Parallel execution means lower latency (max, not sum). Adaptive routing results in lower cost (only complex queries pay for LLM). Structured output provides better UX.

**Cost comparison:**

- **Without decomposition:** LLM rewriting entire complex query (\$0.005) + Embedding 50 docs (\$0.025) = **\$0.03**
- **With decomposition:** Decompose (\$0.001) + Sub-query 1 simple (\$0) + Sub-query 2 simple (\$0) + Sub-query 3 complex (\$0.001) = **\$0.002** — **15x cheaper, better quality.**

This is where agentic retrieval really shines. The agent can intelligently decide which sub-queries need expensive processing (embeddings) and which can be handled with cheap methods (simple preprocessing + BM25).

## The Decision Tree (Or: When to Use What)

**Start here: Do you have search at all?** If not, build BM25 first. Seriously. Stop reading and build it. If you do have search, continue.

**Measure your baseline.** Run your current search for 2–4 weeks and collect user feedback. Are users happy with the results? If yes, stop. Go ship features.

**What's the main complaint?**
- **"Can't find docs that clearly exist"** → Try query rewriting first (\$0.001/query, zero re-indexing). A/B test for 2 weeks.
- **"Results are okay but not great"** → A/B test hybrid search (sparse + embedding rerank). Check if the added latency is worth it; if so, pick on-the-fly (high churn), hot/cold tiers (clear hot docs), or full pre-embedding (stable + massive scale).
- **"Need better semantic understanding"** → Use hybrid search matched to your churn and scale.

| Approach | Data Freshness | Setup Complexity | Query Latency | Model Switching | Chunking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Full-text + query rewriting | Perfect | Low | &lt; 50ms | Trivial | Not needed |
| On-the-fly embedding | Perfect | Low | 200–500ms | Trivial | Needed |
| Hot/cold tiers | Mixed | Medium | 50–100ms | Easy | Needed |
| Full pre-embedding | Stale until reindex | High | &lt; 50ms | Painful | Needed |

**The 80/20 rule:** 60% of systems should stop at full-text plus query rewriting. 25% need hybrid with on-the-fly or hot/cold. 10% need full pre-embedding. 5% need custom solutions.

**Bottom line: Don't be the person who builds the 5% solution for a 60% problem.**
