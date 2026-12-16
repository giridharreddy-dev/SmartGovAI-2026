"""Optional ChromaDB semantic search indexing and query helpers."""

import json
import logging
import os
from typing import Any

logger = logging.getLogger(__name__)

# Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_DIR = os.path.join(BASE_DIR, ".chroma_db")
SCHEMES_DIR = os.path.join(BASE_DIR, "data")

# ChromaDB is optional during test collection and in environments where the
# vector-search dependency is not installed (such as Python 3.15+).
try:
    import chromadb
    from chromadb.utils import embedding_functions
except ImportError:
    chromadb = None
    embedding_functions = None
    logger.warning("ChromaDB is not installed; semantic search is unavailable.")

collection = None

if chromadb is not None:
    try:
        chroma_client = chromadb.PersistentClient(path=DB_DIR)
        sentence_transformer_ef = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"
        )
        collection = chroma_client.get_or_create_collection(
            name="health_schemes",
            embedding_function=sentence_transformer_ef,
        )
    except (OSError, RuntimeError, ValueError):
        logger.exception("Failed to initialize ChromaDB")


def index_schemes() -> None:
    """Read JSON scheme files and index them into ChromaDB."""
    if collection is None:
        logger.error("ChromaDB collection is not initialized. Cannot index schemes.")
        return

    logger.info("Starting semantic indexing of schemes...")
    documents: list[str] = []
    metadatas: list[dict[str, Any]] = []
    ids: list[str] = []

    for filename in sorted(os.listdir(SCHEMES_DIR)):
        if not filename.endswith(".json") or filename in {
            "scheme_schema.json",
            "facilities.json",
        }:
            continue

        filepath = os.path.join(SCHEMES_DIR, filename)
        try:
            with open(filepath, encoding="utf-8") as file:
                data = json.load(file)
        except (OSError, json.JSONDecodeError):
            logger.exception("Error reading %s during semantic indexing", filename)
            continue

        if isinstance(data, dict):
            for name, details in data.items():
                details_dict = details if isinstance(details, dict) else {}
                simplified = details_dict.get("simplified", {})
                simplified = simplified if isinstance(simplified, dict) else {}
                documents.append(
                    f"Title: {name}\nCategory: {details_dict.get('category', '')}\n"
                    f"Description: {simplified.get('description', '')}\n"
                    f"Benefits: {simplified.get('benefits', '')}"
                )
                metadatas.append(
                    {
                        "source": filename,
                        "scheme_name": name,
                        "category": details_dict.get("category", ""),
                    }
                )
                ids.append(name.replace(" ", "_"))
        elif isinstance(data, list):
            for item in data:
                if not isinstance(item, dict) or not item.get("title"):
                    continue
                name = item["title"]
                tags = item.get("tags", [])
                tags_str = ", ".join(tags) if isinstance(tags, list) else str(tags)
                documents.append(
                    f"Title: {name}\nTags: {tags_str}\nDescription: {item.get('description', '')}"
                )
                metadatas.append(
                    {
                        "source": filename,
                        "scheme_name": name,
                        "link": item.get("link", ""),
                        "category": "Health & Wellness",
                    }
                )
                ids.append(name.replace(" ", "_"))

    if documents:
        try:
            collection.upsert(documents=documents, metadatas=metadatas, ids=ids)
            logger.info("Successfully indexed %d schemes for semantic search.", len(documents))
        except (OSError, RuntimeError, ValueError):
            logger.exception("Error during ChromaDB upsert")


def semantic_search(query: str, top_k: int = 5) -> dict[str, Any]:
    """Search the vector database for schemes matching *query*."""
    if collection is None:
        return {"status": "error", "message": "Search engine not initialized."}

    try:
        results = collection.query(query_texts=[query], n_results=top_k)
        matches: list[dict[str, Any]] = []
        if results and results.get("ids"):
            for i, result_id in enumerate(results["ids"][0]):
                metadata = (results.get("metadatas") or [[{}]])[0][i] or {}
                matches.append(
                    {
                        "id": result_id,
                        "scheme_name": metadata.get("scheme_name", ""),
                        "category": metadata.get("category", ""),
                        "distance": (results.get("distances") or [[0.0]])[0][i],
                        "document": (results.get("documents") or [[""]])[0][i],
                    }
                )
        return {"status": "success", "results": matches}
    except (OSError, RuntimeError, ValueError, KeyError, IndexError, TypeError):
        logger.exception("Semantic search failed for query %r", query)
        return {"status": "error", "message": "Semantic search query failed."}
