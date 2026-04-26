"""
Cartly Grocery Brand Dictionary
================================
Maps known grocery brands (both full names and shortened/standardized forms)
to a canonical brand name. Also provides utility functions for brand extraction.

This dictionary is used by the scraper base module and the matching pipeline
to improve brand detection when the upstream API returns an empty brand field.

Extend this dictionary as new brands are encountered.
"""

# Known brand keywords — ordered by specificity (longest first) so that
# "Dempster's" matches before "Country Harvest" could accidentally match.
# Each entry maps a case-insensitive keyword to the canonical brand name.
BRAND_KEYWORDS: dict[str, str] = {
    # --- Bread & Bakery ---
    "dempster's": "Dempster's",
    "dempsters": "Dempster's",
    "country harvest": "Country Harvest",
    "pom": "POM",
    "wonder bread": "Wonder Bread",
    "wonder": "Wonder Bread",
    "villaggio": "Villaggio",
    "little big bread": "Little Big Bread",
    "st-méthode": "St-Méthode",
    "st methode": "St-Méthode",
    "ace bakery": "Ace Bakery",
    "ace": "Ace Bakery",
    "danish": "Danish",
    "cinnabon": "Cinnabon",

    # --- Dairy & Eggs ---
    "lactancia": "Lactancia",
    "lactantia": "Lactantia",
    "natrel": "Natrel",
    "sealtest": "Sealtest",
    "neilson": "Neilson",
    "queens": "Queens",
    "gay lea": "Gay Lea",
    "gaylea": "Gay Lea",
    "black diamond": "Black Diamond",
    "billy bee": "Billy Bee",
    "bee maid": "Bee Maid",
    "burnbrae": "Burnbrae",
    "egg creations": "Egg Creations",
    "iolite": "IOLITE",
    "astro": "Astro",
    "olympic": "Olympic",
    "yoplait": "Yoplait",
    "libero": "Libero",
    "sylvania": "Sylvania",
    "kirkland": "Kirkland",
    "kirkland signature": "Kirkland Signature",
    "maple leaf": "Maple Leaf",
    "zerto": "Zerto",
    "fairy": "Fairy",

    # --- Meat & Seafood ---
    "maple leaf prime": "Maple Leaf Prime",
    "maple leaf natural selections": "Maple Leaf Natural Selections",
    "owl's nest": "Owl's Nest",
    "ollie": "Ollie",
    "silk soy": "Silk Soy",
    "silk": "Silk",
    "janes": "Janes",
    "sabrina's": "Sabrina's",
    "winners": "Winners",
    "winner's": "Winners",
    "sausage": "Sausage",
    "lunn": "Lunn",
    "lunns": "Lunn's",
    "miller": "Miller",
    "boneless": "Boneless",
    "breton": "Breton",
    "christie": "Christie",
    "christie's": "Christie's",
    "cavendish": "Cavendish",
    "harvest creek": "Harvest Creek",
    "yvette": "Yvette",
    "yvette's": "Yvette's",
    "tre Stelle": "Tre Stelle",
    "tre stelle": "Tre Stelle",

    # --- Beverages ---
    "coca-cola": "Coca-Cola",
    "coke": "Coca-Cola",
    "pepsi": "Pepsi",
    "sprite": "Sprite",
    "dr pepper": "Dr Pepper",
    "7up": "7Up",
    "7-up": "7Up",
    "canada dry": "Canada Dry",
    "schweppes": "Schweppes",
    "nescafe": "Nescafe",
    "nescafé": "Nescafe",
    "tassimo": "Tassimo",
    "tim hortons": "Tim Hortons",
    "timothy's": "Timothy's",
    "kicking horse": "Kicking Horse",
    "folgers": "Folgers",
    "maxwell house": "Maxwell House",
    "starbucks": "Starbucks",
    "minute maid": "Minute Maid",
    "tropicana": "Tropicana",
    "oasis": "Oasis",
    "simply orange": "Simply Orange",
    "simply": "Simply",
    "v8": "V8",
    "gatorade": "Gatorade",
    "powerade": "Powerade",
    "bodyarmor": "BodyArmor",
    "vitamin water": "Vitamin Water",
    "evian": "Evian",
    "dasani": "Dasani",
    "aquafina": "Aquafina",
    "nestea": "Nestea",
    "lipton": "Lipton",
    "brisk": "Brisk",
    "fuze": "Fuze",
    "glaceau": "Glaceau",
    "monster": "Monster",
    "red bull": "Red Bull",
    "rockstar": "Rockstar",

    # --- Snacks & Candy ---
    "lays": "Lay's",
    "lay's": "Lay's",
    "ruffles": "Ruffles",
    "doritos": "Doritos",
    "tostitos": "Tostitos",
    "cheetos": "Cheetos",
    "pringles": "Pringles",
    "sun chips": "Sun Chips",
    "miss vickie's": "Miss Vickie's",
    "miss vickies": "Miss Vickie's",
    "kettle brand": "Kettle Brand",
    "kettle chips": "Kettle Brand",
    "kettle": "Kettle Brand",
    "old dutch": "Old Dutch",
    "dare": "Dare",
    "dare's": "Dare",
    "keebler": "Keebler",
    "kellogg's": "Kellogg's",
    "kelloggs": "Kellogg's",
    "general mills": "General Mills",
    "post": "Post",
    "post cereal": "Post",
    "quaker": "Quaker",
    "quaker oats": "Quaker",
    "nature valley": "Nature Valley",
    "fibre one": "Fibre One",
    "special k": "Special K",
    "cadbury": "Cadbury",
    "hershey's": "Hershey's",
    "hersheys": "Hershey's",
    "nestle": "Nestlé",
    "nestlé": "Nestlé",
    "mars": "Mars",
    "milky way": "Milky Way",
    "m&m's": "M&M's",
    "m&ms": "M&M's",
    "reeses": "Reese's",
    "reese's": "Reese's",
    "oreo": "Oreo",
    "chips ahoy": "Chips Ahoy",
    "ritz": "Ritz",
    "premium plus": "Premium Plus",

    # --- Condiments, Sauces & Spreads ---
    "heinz": "Heinz",
    "french's": "French's",
    "frenchs": "French's",
    "kraft": "Kraft",
    "krazy ketchup": "Krazy Ketchup",
    "classico": "Classico",
    "prego": "Prego",
    "ragu": "Ragú",
    "ragú": "Ragú",
    "barilla": "Barilla",
    "catelli": "Catelli",
    "primo": "Primo",
    "unico": "Unico",
    "heluva good": "Heluva Good",
    "heluva": "Heluva Good",
    "diana": "Diana",
    "club house": "Club House",
    "mccormick": "McCormick",
    "smuckers": "Smucker's",
    "smucker's": "Smucker's",
    "e.d. smith": "E.D. Smith",
    "ed smith": "E.D. Smith",
    "kewpie": "Kewpie",
    "hellmann's": "Hellmann's",
    "hellmanns": "Hellmann's",
    "miracle whip": "Miracle Whip",
    "mazola": "Mazola",
    "crisco": "Crisco",
    "becel": "Becel",
    "country crock": "Country Crock",
    "nutella": "Nutella",
    "jif": "Jif",
    "skippy": "Skippy",
    "diana's": "Diana's",

    # --- Pasta, Rice & Grains ---
    "ben's original": "Ben's Original",
    "bens original": "Ben's Original",
    "bens": "Ben's Original",
    "minute rice": "Minute Rice",
    "minute": "Minute Rice",
    "success rice": "Success Rice",
    "rice a roni": "Rice-A-Roni",
    "knorr": "Knorr",
    "roni": "Roni",

    # --- Canned & Packaged Goods ---
    "campbell's": "Campbell's",
    "campbells": "Campbell's",
    "habitant": "Habitant",
    "dempster": "Dempster",
    "del monte": "Del Monte",
    "delmonte": "Del Monte",
    "dole": "Dole",
    "clover leaf": "Clover Leaf",
    "gold seal": "Gold Seal",
    "bumble bee": "Bumble Bee",
    "ocean's": "Ocean's",
    "oceans": "Ocean's",
    "kraft dinner": "Kraft Dinner",
    "chef boyardee": "Chef Boyardee",
    "spam": "SPAM",
    "charcut": "Charcut",
    "charcuterie": "Charcuterie",

    # --- Frozen Foods ---
    "michelina's": "Michelina's",
    "michelinas": "Michelina's",
    "mccain": "McCain",
    "mccain's": "McCain",
    "delissio": "Delissio",
    "digiorno": "DiGiorno",
    "di giorno": "DiGiorno",
    "dr. oetker": "Dr. Oetker",
    "dr oetker": "Dr. Oetker",
    "oetker": "Dr. Oetker",
    "eddie's": "Eddie's",
    "the real deal": "The Real Deal",
    "green giant": "Green Giant",
    "bird's eye": "Bird's Eye",
    "birds eye": "Bird's Eye",
    "mrs. richfield's": "Mrs. Richfield's",
    "mrs richfields": "Mrs. Richfield's",
    "richfields": "Mrs. Richfield's",

    # --- International Foods ---
    "patak's": "Patak's",
    "pataks": "Patak's",
    "tasty bite": "Tasty Bite",
    "tasty": "Tasty Bite",
    "vHALE": "VHALE",
    "vHale": "VHALE",
    "vhale": "VHALE",
    "v-hale": "VHALE",

    # --- Household & Cleaning ---
    "tide": "Tide",
    "gain": "Gain",
    "downy": "Downy",
    "bounce": "Bounce",
    "cascade": "Cascade",
    "dawn": "Dawn",
    "clorox": "Clorox",
    "lysol": "Lysol",
    "fantastik": "Fantastik",
    "mr. clean": "Mr. Clean",
    "swiffer": "Swiffer",
    "pinesol": "Pine-Sol",
    "febreze": "Febreze",
    "glad": "Glad",
    "zip loc": "Ziploc",
    "ziploc": "Ziploc",
    "scotties": "Scotties",
    "kleenex": "Kleenex",
    "charmin": "Charmin",
    "bounty": "Bounty",
    "puffs": "Puffs",
    "viva": "Viva",
    "sponge towels": "Sponge Towels",
    "purex": "Purex",
    "sunlight": "Sunlight",
    "finish": "Finish",
    "jamieson": "Jamieson",
    "webber naturals": "Webber Naturals",

    # --- Baby & Personal Care ---
    "huggies": "Huggies",
    "pampers": "Pampers",
    "johnson's": "Johnson's",
    "johnsons": "Johnson's",
    "aveeno": "Aveeno",
    "neutrogena": "Neutrogena",
    "dove": "Dove",
    "dove men+care": "Dove Men+Care",
    "axe": "Axe",
    "old spice": "Old Spice",
    "secret": "Secret",
    "gillette": "Gillette",
    "venus": "Venus",
    "colgate": "Colgate",
    "crest": "Crest",
    "oral-b": "Oral-B",
    "oral b": "Oral-B",
    "sensodyne": "Sensodyne",
    "listerine": "Listerine",
    "head & shoulders": "Head & Shoulders",
    "pantene": "Pantene",
    "garnier": "Garnier",
    "l'oréal": "L'Oréal",
    "loreal": "L'Oréal",
    "l'oreal": "L'Oréal",

    # --- Pet ---
    "purina": "Purina",
    "purina one": "Purina One",
    "purina pro plan": "Purina Pro Plan",
    "whiskas": "Whiskas",
    "friskies": "Friskies",
    "fancy feast": "Fancy Feast",
    "iams": "Iams",
    "eukanuba": "Eukanuba",
    "hill's science diet": "Hill's Science Diet",
    "hills science diet": "Hill's Science Diet",
    "royal canin": "Royal Canin",
    "pedigree": "Pedigree",
    "beneful": "Beneful",
    "alpo": "Alpo",
    "cesar": "Cesar",
    "greenies": "Greenies",
    "milk-bone": "Milk-Bone",
    "milk bone": "Milk-Bone",
    "temptations": "Temptations",
    "dreamies": "Dreamies",

    # --- Store Brands (catch these last) ---
    "president's choice": "President's Choice",
    "presidents choice": "President's Choice",
    "pc": "President's Choice",
    "no name": "No Name",
    "great value": "Great Value",
    "selection": "Selection",
    "compliments": "Compliments",
    "irresistibles": "Irresistibles",
    "our finest": "Our Finest",
    "market experience": "Market Experience",
    "simply free": "Simply Free",
    "blue menu": "Blue Menu",
    "black label": "Black Label",
    "decadent": "Decadent",
    "carlton": "Carlton",
    "annalisa": "Annalisa",
    "tonic": "Tonic",
    "saint-david": "Saint-David",
}

# Brands that are false-positive-prone short words — skip these in brand extraction
# unless context confirms them. These are common English words that appear in product names.
BRAND_AVOID_LIST: set[str] = {
    "minute", "kettle", "danish", "boneless", "sausage", "pom", "ace", "brisk",
    "pure", "plus", "finish", "wonder", "tonic", "healthy", "nature", "simply",
    "lunn", "miller", "ollie", "breton", "olympic", "libero", "sylvania", "zerto",
    "fairy", "primo", "dare", "winner", "winners", "catelli", "roni",
}

# Brands that are "generic categories" — words that look like brands but are
# actually product types. Used to prevent false positives.
GENERIC_BRAND_WORDS: set[str] = {
    "premium", "classic", "original", "organic", "natural", "pure",
    "fresh", "gold", "silver", "deluxe", "select", "supreme",
    "traditional", "home style", "homestyle", "country",
}

# Longest-first sort for BRAND_KEYWORDS so that multi-word brands match first
_BRAND_KEYWORDS_SORTED: list[tuple[str, str]] = sorted(
    BRAND_KEYWORDS.items(),
    key=lambda x: (-len(x[0].split()), x[0].lower()),
)


def extract_brand(product_name: str, known_brand: str | None = None) -> str:
    """
    Extract a brand from a product name string.
    
    Strategy:
    1. If known_brand is already a non-empty, non-trivial string, return it.
    2. Check the product name against BRAND_KEYWORDS (longest match wins).
    3. Skip words in BRAND_AVOID_LIST or GENERIC_BRAND_WORDS.
    4. Return empty string if no brand found.
    
    Args:
        product_name: The product name string to search.
        known_brand: An already-known brand from the upstream API (may be empty).
        
    Returns:
        Canonical brand name string, or empty string if none found.
    """
    # Step 1: If the API already gave us a brand, just return it
    if known_brand and known_brand.strip():
        clean = known_brand.strip()
        if clean.lower() not in GENERIC_BRAND_WORDS:
            return clean
    
    if not product_name:
        return ""
    
    name_lower = product_name.lower()
    
    # Step 2: Check against sorted brand keywords (longest first)
    for keyword, canonical_brand in _BRAND_KEYWORDS_SORTED:
        # Skip short generic words that aren't actually brands
        if keyword in BRAND_AVOID_LIST:
            continue
            
        # Match full keyword (can be multi-word)
        if keyword in name_lower:
            # For single-word brands, ensure it's a whole word match
            if len(keyword.split()) == 1:
                if _is_whole_word(name_lower, keyword):
                    return canonical_brand
            else:
                return canonical_brand
    
    # Step 3: Check single words individually for whole-word matches
    words = name_lower.split()
    for word in words:
        word_clean = word.strip("()[]{}\"'.,!?;:")
        if not word_clean or len(word_clean) < 2:
            continue
        if word_clean in BRAND_AVOID_LIST:
            continue
        if word_clean in GENERIC_BRAND_WORDS:
            continue
        canonical = BRAND_KEYWORDS.get(word_clean)
        if canonical:
            return canonical
    
    return ""


def extract_generic_name(product_name: str, brand: str = "") -> str:
    """
    Extract a generic product name by removing the brand prefix.
    
    For example:
      "Lay's Classic Potato Chips" -> "Classic Potato Chips"
      "Heinz Tomato Ketchup" -> "Tomato Ketchup"
      "Crunchy Peanut Butter" (no brand) -> "Crunchy Peanut Butter"
      
    Args:
        product_name: The full product name.
        brand: The brand to strip (if known).
        
    Returns:
        The generic product name (without brand prefix).
    """
    if not product_name:
        return ""
    
    result = product_name.strip()
    
    if brand:
        brand_lower = brand.lower().strip()
        result_lower = result.lower()
        
        # Try to strip brand prefix at the very start of the name
        if result_lower.startswith(brand_lower):
            suffix = result[len(brand):].strip()
            # Clean up leading possessive/apostrophe artifacts
            suffix = suffix.lstrip("'s's,").strip()
            if suffix:
                return suffix
        
        # Try to find the brand keyword within the name (as whole word)
        # and strip it if it appears at the start
        brand_key = _find_keyword_for_brand(brand)
        if brand_key:
            keyword_lower = brand_key.lower()
            kw_idx = result_lower.find(keyword_lower)
            if kw_idx == 0:
                # Keyword is at the very start
                suffix = result[len(brand_key):].strip().strip("-'s,").strip()
                if suffix:
                    return suffix
            elif kw_idx > 0 and result[kw_idx - 1] == ' ':
                # Keyword starts at a word boundary
                suffix = result[kw_idx + len(brand_key):].strip().strip("-'s,").strip()
                prefix = result[:kw_idx].strip()
                combined = (prefix + " " + suffix).strip()
                if combined and combined.lower() != result_lower:
                    return combined
    
    return result if result else product_name.strip()


def _is_whole_word(text: str, word: str) -> bool:
    """Check if 'word' appears as a whole word in 'text'."""
    import re
    # Use a lookahead to ensure the word is not followed by 's or other word chars
    return bool(re.search(
        r'(?<!\w)' + re.escape(word) + r"(?!'s)(?!\w)",
        text
    ))


def _find_keyword_for_brand(canonical_brand: str) -> str | None:
    """
    Find the dictionary keyword (key, not value) that maps to 'canonical_brand'.
    Returns the first match, or None.
    """
    for keyword, brand_value in BRAND_KEYWORDS.items():
        if brand_value.lower() == canonical_brand.lower():
            return keyword
    return None


# Convenience: check if a brand is a known store brand
STORE_BRANDS: set[str] = {
    "President's Choice",
    "No Name",
    "Great Value",
    "Selection",
    "Compliments",
    "Irresistibles",
    "Our Finest",
    "Market Experience",
    "Simply Free",
    "Blue Menu",
    "Black Label",
    "Decadent",
    "Carlton",
    "Annalisa",
}


def is_store_brand(brand: str) -> bool:
    """Check if a brand is a store brand (generic/private label)."""
    if not brand:
        return False
    return brand.strip().lower() in {b.lower() for b in STORE_BRANDS}


__all__ = [
    "BRAND_KEYWORDS",
    "BRAND_AVOID_LIST",
    "GENERIC_BRAND_WORDS",
    "STORE_BRANDS",
    "extract_brand",
    "extract_generic_name",
    "is_store_brand",
]
