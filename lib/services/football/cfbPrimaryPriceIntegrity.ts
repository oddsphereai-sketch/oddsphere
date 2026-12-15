import type { NcaafBookOdds, NcaafGame } from "./balldontlieNcaafSlate";
import type { CfbForwardMarketHistoryEvidence, CfbForwardOperationalOpening } from "./cfbForwardEvidence";

export const CFB_PRIMARY_PRICE_INTEGRITY_RELEASE =
  "cfb_primary_price_integrity_2026_12_15_r3_verified_fresno_ownership" as const;
export const CFB_PRIMARY_PRICE_INTEGRITY_BOWL_RELEASE =
  "cfb_primary_price_integrity_2026_12_13_r2_verified_bowl_ownership" as const;
export const CFB_PRIMARY_PRICE_INTEGRITY_LEGACY_RELEASE =
  "cfb_primary_price_integrity_2026_12_12_r1_exact_fixture_quarantine" as const;

export type CfbPrimaryPriceIntegrityReceipt = {
  release: typeof CFB_PRIMARY_PRICE_INTEGRITY_RELEASE | typeof CFB_PRIMARY_PRICE_INTEGRITY_BOWL_RELEASE | typeof CFB_PRIMARY_PRICE_INTEGRITY_LEGACY_RELEASE;
  incident: "navy_army_2026_12_12_primary_selection_ownership" | "buffalo_north_texas_2026_12_15_primary_selection_ownership" | "south_alabama_fresno_2026_12_16_primary_selection_ownership";
  provider: "balldontlie";
  providerGameId: "457506" | "977617" | "981132";
  disposition: "quarantined_use_existing_named_book_fallback";
};

/** Exact native DraftKings contracts prove these reviewed primary fixture
 * owners are reversed. Quarantine the source; never guess how to swap prices.
 * Keep Navy's original R1 receipt literal so old locked readers do not migrate. */
export function cfbPrimaryPriceIntegrityReceipt(game: NcaafGame): CfbPrimaryPriceIntegrityReceipt | null {
  if (game.providerGameId === "457506" && game.season === 2026 &&
      game.away.id === 23 && game.away.abbreviation === "NAVY" &&
      game.home.id === 18 && game.home.abbreviation === "ARMY" &&
      Date.parse(game.scheduledStart) === Date.parse("2026-12-12T20:00:00Z")) {
    return {
      release: CFB_PRIMARY_PRICE_INTEGRITY_LEGACY_RELEASE,
      incident: "navy_army_2026_12_12_primary_selection_ownership",
      provider: "balldontlie", providerGameId: "457506",
      disposition: "quarantined_use_existing_named_book_fallback",
    };
  }
  if (game.providerGameId === "977617" && game.season === 2026 &&
      game.away.id === 83 && game.away.abbreviation === "BUF" &&
      game.home.id === 24 && game.home.abbreviation === "UNT" &&
      Date.parse(game.scheduledStart) === Date.parse("2026-12-16T02:00:00Z")) {
    return {
      release: CFB_PRIMARY_PRICE_INTEGRITY_BOWL_RELEASE,
      incident: "buffalo_north_texas_2026_12_15_primary_selection_ownership",
      provider: "balldontlie", providerGameId: "977617",
      disposition: "quarantined_use_existing_named_book_fallback",
    };
  }
  if (game.providerGameId === "981132" && game.season === 2026 &&
      game.away.id === 132 && game.away.abbreviation === "USA" &&
      game.home.id === 96 && game.home.abbreviation === "FRES" &&
      Date.parse(game.scheduledStart) === Date.parse("2026-12-17T00:30:00Z")) {
    return {
      release: CFB_PRIMARY_PRICE_INTEGRITY_RELEASE,
      incident: "south_alabama_fresno_2026_12_16_primary_selection_ownership",
      provider: "balldontlie", providerGameId: "981132",
      disposition: "quarantined_use_existing_named_book_fallback",
    };
  }
  return null;
}

function blocked(game: NcaafGame, book: NcaafBookOdds | null): boolean {
  return !!book && !!cfbPrimaryPriceIntegrityReceipt(game) &&
    (book.provider === undefined || book.provider === "balldontlie");
}

export function trustedCfbSourceBooks(game: NcaafGame, books: NcaafBookOdds[]): NcaafBookOdds[] {
  return cfbPrimaryPriceIntegrityReceipt(game) ? books.filter(book => !blocked(game, book)) : books;
}

export function trustedCfbSourceBook(game: NcaafGame, book: NcaafBookOdds | null): NcaafBookOdds | null {
  return blocked(game, book) ? null : book;
}

export function trustedCfbOperationalOpening(game: NcaafGame, opening: CfbForwardOperationalOpening | null): CfbForwardOperationalOpening | null {
  return opening && blocked(game, opening.quote) ? null : opening;
}

/** Read-only view for a NEW, incident-qualified publication. Stored rows and
 * their hashes remain unchanged; legacy locks never opt into this projection. */
export function trustedCfbSourceHistory(game: NcaafGame, rows: CfbForwardMarketHistoryEvidence[]): CfbForwardMarketHistoryEvidence[] {
  if (!cfbPrimaryPriceIntegrityReceipt(game)) return rows;
  return rows.map(row => {
    if (row.providerGameId !== game.providerGameId || Date.parse(row.gameStartAt) !== Date.parse(game.scheduledStart)) return row;
    const market = row.payload.market;
    const hasBlocked = [market.current, market.providerOpening, market.operationalOpening?.quote ?? null,
      ...market.currentBooks, ...(market.displayBooks ?? [])].some(book => blocked(game, book));
    if (!hasBlocked) return row;
    return { ...row, payload: { ...row.payload,
      // This old context was built from the same untrusted primary prices.
      // Keep unrelated public/sharp source records in market below.
      contextualEvidenceCapture: undefined,
      market: { ...market,
        current: trustedCfbSourceBook(game, market.current),
        currentBooks: trustedCfbSourceBooks(game, market.currentBooks),
        ...(market.displayBooks ? { displayBooks: trustedCfbSourceBooks(game, market.displayBooks) } : {}),
        providerOpening: trustedCfbSourceBook(game, market.providerOpening),
        operationalOpening: trustedCfbOperationalOpening(game, market.operationalOpening),
      },
    } };
  });
}

export function cfbPublicationUsesPrimaryPriceIntegrity(game: NcaafGame, receipt: CfbPrimaryPriceIntegrityReceipt | undefined): boolean {
  const expected = cfbPrimaryPriceIntegrityReceipt(game);
  return !!expected && !!receipt && Object.entries(expected).every(([key,value]) => receipt[key as keyof typeof receipt] === value);
}
