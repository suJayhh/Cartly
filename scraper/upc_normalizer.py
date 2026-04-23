#!/usr/bin/env python3
"""
Cartly UPC Normalization Module
Normalizes product names and generates consistent synthetic UPCs for fuzzy matching.
"""

import re
import json
import hashlib
from pathlib import Path
from datetime import datetime


class UPCNormalizer:
    STOP_WORDS = {
        'fresh', 'organic', 'natural', 'premium', 'choice', 'select',
        'grade', 'family', 'value', 'size', 'pack', 'package', 'multi',
        'large', 'xl', 'medium', 'small', 'jumbo', 'classic', 'original'
    }
    SIZE_PATTERNS = [
        r'\d+\s*(g|kg|ml|l|lb|lbs|oz|ea)\b',
        r'\d+\.\d+\s*(g|kg|ml|l|lb|lbs|oz)',
        r'\d+\s*count',
        r'\d+\s*pk',
        r'\d+\s*x\s*\d+',
        r'\(\d+\s*(g|kg|ml|l)\)',
        r'\d+\s*-\s*\d+\s*(g|kg|ml|l)',
        r'\d+\s*(g|kg|ml|l)\s*-\s*\d+\s*(g|kg|ml|l)',
    ]
    
    def __init__(self, cache_dir=None):
        self.cache_dir = cache_dir or Path(__file__).parent / "data"
        self.cache_dir.mkdir(exist_ok=True)
        self.mapping_file = self.cache_dir / "upc_mapping.json"
        self.mapping = self._load_mapping()
    
    def _load_mapping(self):
        if self.mapping_file.exists():
            with open(self.mapping_file) as f:
                return json.load(f)
        return {}
    
    def _save_mapping(self):
        with open(self.mapping_file, 'w') as f:
            json.dump(self.mapping, f, indent=2)
    
    def normalize_name(self, name: str) -> str:
        if not name:
            return ""
        n = name.lower().strip()
        for p in self.SIZE_PATTERNS:
            n = re.sub(p, '', n, flags=re.IGNORECASE)
        n = re.sub(r'[^\w\s]', ' ', n)
        return ' '.join(w for w in n.split() if w not in self.STOP_WORDS and len(w) > 1).strip()
    
    def generate_synthetic_upc(self, normalized_name: str) -> str:
        if not normalized_name:
            return ""
        h = hashlib.sha256(f"Cartly:{normalized_name}".encode()).hexdigest()[:12]
        digits = ''.join(c if c.isdigit() else str(ord(c)) for c in h)[:11]
        total = sum(int(d) * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(digits)))
        check_digit = (10 - (total % 10)) % 10
        return digits + str(check_digit)
    
    def get_upc(self, item: dict) -> str:
        norm = self.normalize_name(item.get('name', '') or item.get('raw_text', ''))
        if not norm:
            return ""
        if norm in self.mapping:
            return self.mapping[norm]
        upc = self.generate_synthetic_upc(norm)
        self.mapping[norm] = upc
        return upc
    
    def process_items(self, items: list, source: str = "unknown") -> list:
        for item in items:
            item['upc'] = self.get_upc(item)
            item['normalized_name'] = self.normalize_name(item.get('name', ''))
            if 'source' not in item:
                item['source'] = source
        self._save_mapping()
        return items


def process_unified_dataset():
    """Process the unified_prices_latest.json and create normalized version."""
    scraper_dir = Path(__file__).parent
    unified_file = scraper_dir / "data" / "unified_prices_latest.json"
    
    print(f"Loading {unified_file}...")
    with open(unified_file) as f:
        data = json.load(f)
    
    normalizer = UPCNormalizer()
    total = len(data.get('items', []))
    
    print(f"Processing {total} items...")
    for item in data['items']:
        item['upc'] = normalizer.get_upc(item)
        item['normalized_name'] = normalizer.normalize_name(item.get('name', ''))
    
    # Update metadata
    data['metadata'] = data.get('metadata', {})
    data['metadata']['normalized_at'] = datetime.now().isoformat()
    data['metadata']['total_items'] = total
    
    output_file = unified_file.parent / "unified_prices_normalized.json"
    with open(output_file, 'w') as f:
        json.dump(data, f, indent=2)
    
    print(f"✅ Processed {total} items → {output_file}")
    print(f"📊 UPC mapping saved to {normalizer.mapping_file}")
    
    return data['items']


if __name__ == "__main__":
    process_unified_dataset()