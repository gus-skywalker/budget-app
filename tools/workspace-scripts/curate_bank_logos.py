#!/usr/bin/env python3
"""Curate Brazilian bank SVG logos for CoBudget/Open Finance."""

from __future__ import annotations

import shutil
import unicodedata
from pathlib import Path


# Change these paths if the local clone or target app moves.
SOURCE_ROOT_CANDIDATES = [
    Path("/Users/guga/workspace/Bancos-em-SVG"),
    Path("/Users/guga/workspace/budget/Bancos-em-SVG"),
]
SOURCE_ROOT = next(
    (path for path in SOURCE_ROOT_CANDIDATES if path.exists()),
    SOURCE_ROOT_CANDIDATES[0],
)
TARGET_ROOT = Path("/Users/guga/workspace/budget/budget-app/public/bank-logos")


BANKS = {
    "001": ["Banco do Brasil S.A"],
    "004": ["Banco do Nordeste do Brasil S.A"],
    "033": ["Banco Santander Brasil S.A"],
    "041": ["Banrisul"],
    "070": ["BRB - Banco de Brasília"],
    "077": ["Banco Inter S.A"],
    "104": ["Caixa Econômica Federal"],
    "136": ["Unicred"],
    "184": ["Itaú BBA", "Itaú Unibanco S.A"],
    "197": ["Stone Pagamentos S.A"],
    "208": ["Banco BTG Pacutal"],
    "237": ["Bradesco S.A"],
    "260": ["Nu Pagamentos S.A (Nubank)", "Nu Pagamentos S.A"],
    "290": ["PagSeguro Internet S.A"],
    "301": ["RecargaPay"],
    "318": ["Banco BMG"],
    "323": ["Mercado Pago"],
    "335": ["Banco Digio"],
    "336": ["Banco C6 S.A"],
    "341": ["Itaú Unibanco S.A"],
    "348": ["XP Investimentos"],
    "380": ["PicPay"],
    "389": ["Banco Mercantil do Brasil S.A"],
    "422": ["Banco Safra S.A"],
    "536": ["Neon"],
    "611": ["Banco Paulista"],
    "623": ["Banco PAN"],
    "637": ["Banco Sofisa"],
    "655": ["Banco BV", "Banco Votorantim"],
    "724": ["Porto Bank"],
    "745": ["Citi"],
    "748": ["Sicredi"],
    "756": ["Sicoob"],
    "000-celcoin": ["Rede Celcoin"],
    "000-infinitepay": ["InfinitePay"],
    "000-meliuz": ["Méliuz"],
    "000-midway": ["Midway"],
    "000-pagueveloz": ["PagueVeloz", "PagueVeloz (Serasa)"],
}


ALIASES = {
    "next": "237",
    "caixa-tem": "104",
    "woop": "748",
    "safrapay": "422",
    "safra-financeira": "422",
    "itau-bba": "184",
    "itau-empresas": "341",
    "itau-emps": "341",
    "necton": "208",
    "pagbank": "290",
    "uber-conta-digio": "335",
}


PREFERRED_SVG_FILES = {
    "001": ["banco-do-brasil-sem-fundo.svg"],
    "184": ["itau-2-laranja.svg"],
    "197": ["stone.svg"],
    "260": ["nubank-logo-2021.svg"],
    "336": ["c6 bank.svg"],
    "341": ["itau-2-laranja.svg"],
}


GENERIC_BANK_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="Banco">
  <rect width="128" height="128" rx="24" fill="#101820"/>
  <path d="M22 54h84L64 26 22 54Z" fill="#F4F7FB"/>
  <path d="M30 61h12v32H30V61Zm28 0h12v32H58V61Zm28 0h12v32H86V61Z" fill="#F4F7FB"/>
  <path d="M24 98h80v10H24V98Z" fill="#F4F7FB"/>
</svg>
"""


_DIR_CACHE: list[Path] | None = None


def normalize(text: str) -> str:
    """Remove accents/combining marks, lowercase, and trim surrounding space."""
    decomposed = unicodedata.normalize("NFD", text.strip())
    without_marks = "".join(
        char for char in decomposed if unicodedata.category(char) != "Mn"
    )
    return unicodedata.normalize("NFC", without_marks).lower()


def iter_dirs() -> list[Path]:
    global _DIR_CACHE

    if _DIR_CACHE is not None:
        return _DIR_CACHE

    if not SOURCE_ROOT.exists():
        print(f"❌ Repositório fonte não encontrado: {SOURCE_ROOT}")
        _DIR_CACHE = []
        return []

    _DIR_CACHE = sorted(
        (path for path in SOURCE_ROOT.rglob("*") if path.is_dir()),
        key=lambda path: normalize(str(path.relative_to(SOURCE_ROOT))),
    )
    return _DIR_CACHE


def find_dir_by_name(names: list[str]) -> Path | None:
    directories = iter_dirs()
    normalized_names = [normalize(name) for name in names]

    for folder in directories:
        folder_name = normalize(folder.name)
        if folder_name in normalized_names:
            return folder

    for folder in directories:
        folder_name = normalize(folder.name)
        if any(name in folder_name or folder_name in name for name in normalized_names):
            return folder

    return None


def is_less_preferred_variant(svg: Path) -> bool:
    stem = normalize(svg.stem)
    has_background = "fundo" in stem and "sem-fundo" not in stem
    return "branco" in stem or has_background


def choose_svg(folder: Path, preferred_files: list[str] | None = None) -> Path | None:
    svgs = sorted(
        folder.rglob("*.svg"),
        key=lambda path: (
            "nome" in normalize(path.stem),
            is_less_preferred_variant(path),
            len(path.relative_to(folder).parts),
            normalize(str(path.relative_to(folder))),
        ),
    )

    preferred_names = {normalize(name) for name in preferred_files or []}
    for svg in svgs:
        if normalize(svg.name) in preferred_names:
            return svg

    return svgs[0] if svgs else None


def copy_logo(target_name: str, folder_names: list[str]) -> Path | None:
    folder = find_dir_by_name(folder_names)
    if folder is None:
        print(f"❌ Pasta não encontrada para {target_name}: {', '.join(folder_names)}")
        return None

    print(f"🏦 {target_name}: {folder.relative_to(SOURCE_ROOT)}")

    svg = choose_svg(folder, PREFERRED_SVG_FILES.get(target_name))
    if svg is None:
        print(f"⚠️ SVG não encontrado para {target_name}: {folder}")
        return None

    TARGET_ROOT.mkdir(parents=True, exist_ok=True)
    destination = TARGET_ROOT / f"{target_name}.svg"
    shutil.copy2(svg, destination)
    print(f"✅ {destination.name} <- {svg.name}")
    return destination


def copy_alias(alias: str, source_code: str) -> None:
    source = TARGET_ROOT / f"{source_code}.svg"
    destination = TARGET_ROOT / f"{alias}.svg"

    if not source.exists():
        print(f"⚠️ Alias ignorado: {alias}.svg depende de {source_code}.svg")
        return

    shutil.copy2(source, destination)
    print(f"🔁 {destination.name} <- {source.name}")


def ensure_generic_fallback() -> None:
    TARGET_ROOT.mkdir(parents=True, exist_ok=True)
    fallback = TARGET_ROOT / "generic-bank.svg"

    if fallback.exists():
        print(f"🏦 fallback já existe: {fallback.name}")
        return

    fallback.write_text(GENERIC_BANK_SVG, encoding="utf-8")
    print(f"✅ fallback criado: {fallback.name}")


def main() -> None:
    print(f"🏦 Fonte: {SOURCE_ROOT}")
    print(f"🏦 Destino: {TARGET_ROOT}")

    for code, names in BANKS.items():
        copy_logo(code, names)

    for alias, source_code in ALIASES.items():
        copy_alias(alias, source_code)

    ensure_generic_fallback()


if __name__ == "__main__":
    main()
