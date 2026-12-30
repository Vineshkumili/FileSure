# Company story from filings

A static browser page that turns company filings into a year-by-year story. The included sample is a made-up company; the page can also display another company from a compatible JSON file.

No framework or backend server is required. A static web server is used for local development because the sample is fetched from `filings.json`.

## How it works

`filings.json` or your JSON file/pasted text → `analyse.js` (normalize, check and analyse) → `app.js` (display) → browser.

`styles.css` holds the design. Uploaded files and pasted JSON are processed in the browser and are not sent anywhere. The sample is fetched from the local static server.

## JSON format

The top level needs a `filings` list:

```json
{
  "company": "Example Company",
  "note": "Optional note shown below the summary",
  "filings": [
    {
      "id": "S1001",
      "form": "Accounts",
      "filed": "2024-10-29",
      "financial_year": "2023-24",
      "unit": "lakhs",
      "revenue": 120,
      "profit": 10
    }
  ]
}
```

`company` and `note` are optional. `filings` must be a non-empty list with no more than 5,000 entries.

Each filing needs:

- `id`: filing identifier
- `form`: one of the supported form names below
- `filed`: filing date in `YYYY-MM-DD` or `DD/MM/YYYY` format
- `financial_year`: optional; if omitted or invalid, the financial year is derived from the filing date

Supported forms and important fields:

| Form | Important fields |
|---|---|
| `Incorporation` | `directors`, `capital_inr` |
| `Accounts` | `unit`, `revenue`, `profit` |
| `Annual return` | `shareholders` |
| `Share allotment` | `shares`, `raised_inr` |
| `Loan registered` | `lender`, `amount_inr` |
| `Loan repaid` | `lender`, `amount_inr` |
| `Director left` | `name` |
| `Director joined` | `name` |

For `Accounts`, `unit` must be `rupees`, `lakhs`, or `crores`. The application converts these internally to lakhs before comparing figures.

Amounts named with `_inr` are interpreted as rupees. The app converts them to lakhs for display.

## Data problems and how they are handled

| Problem | Handling |
|---|---|
| S1081 listed twice, two date formats | Counted once |
| Rupees, lakhs and crores mixed | Converted to one unit |
| 2023-24 looks like crores filed as lakhs | Shown as crores, marked as an assumption |
| 2021-22 accounts filed again | Later filing used, both values shown |
| No 2020-21 accounts | Gap left empty |
| Loan repaid before it was registered | Flagged, dates unchanged |
| 2019-20 accounts filed late | Noted only |
| Annual returns missing for some years | Listed |

## Known limits

- Two neighbouring years with wrong units can be missed.
- Unit corrections are estimates; confirm with the original filings.
- Filing-number sequence is used only as a clue for repayment/registration inconsistencies. It is not proof because filing numbers do not always follow filing dates.
- Loan matching for repayment/registration checks requires the same lender and the same `amount_inr`. Slight spelling or amount differences may prevent a match.
- The app validates only the fields needed for its checks and display. It does not verify a filing against the original statutory record.
- A file selected with the file input must be 2 MB or smaller. Pasted JSON has no 2 MB file-input limit, but the analysis still rejects more than 5,000 filings.

## Run locally

From the project directory:

```bash
python3 -m http.server
```

Then open http://localhost:8000.

The static server is needed for the sample fetch. Opening `index.html` directly with `file://` may prevent `filings.json` from loading, although a file or pasted JSON can still be used in some browsers.
