# CropWise: Crop Recommendation (MERN)

A web app for shortlisting crops from seven soil and climate readings, and reviewing past recommendations. This is a separate MERN adaptation of [the original Python/FastAPI project](https://github.com/Datta-cloud/crop-recommendation-system).

## What it does

- Enter nitrogen, phosphorus, potassium, temperature, humidity, pH and rainfall. Use the sample button for a quick demo.
- Get three crop suggestions ranked by model score. The rice sample gives rice as the top result.
- Open or delete saved recommendations. Values are validated server-side, and history shows the latest 50 entries.
- Shows loading states and errors on mobile and desktop.

## Demo

![CropWise showing a sample shortlist and the saved history entry](docs/demo.png)

### Saved history after refreshing
The sample recommendation stays in MongoDB when the page reloads. **View** restores the original inputs and crop shortlist.

![Saved crop recommendation after reloading the app](docs/saved-history.png)

### Mobile layout
The input form, crop shortlist and saved history stack on a narrow screen.

<img src="docs/mobile-demo.png" alt="CropWise recommendation and saved history on a mobile viewport" width="390">

## Architecture

React (Vite) → Express API on Node.js → crop model inference in Node + MongoDB history.
Python is only needed to retrain and export the Random Forest, not to start the app. The exported tree snapshot is bundled. The model was retrained from the original dataset with the same split and settings. The JavaScript predictor matched the Python rankings and scores on all 440 held-out rows. See the [scikit-learn Random Forest reference](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html) for how the model averages the trees’ class probabilities.

| Route | Purpose |
|---|---|
| POST /api/recommendations | Validate the seven numeric inputs, predict, then save |
| GET /api/recommendations | List the most recent 50 recommendations |
| DELETE /api/recommendations/:id | Delete a saved recommendation |

## Quick start

1. Install Node.js 22.9 or later (Node.js 24 LTS recommended) and have a running MongoDB database. A local server on port 27017 works. If you already have Docker, run `docker compose up -d mongo` from the project folder. For Atlas, put the connection string in your local .env.
2. Copy .env.example to .env and adjust the database settings if needed. Never commit .env or connection credentials.
3. Run `npm ci`.
4. Run `npm run build` and then `npm start`. Open http://localhost:3000.
5. Click **Use sample**, then **Recommend crops**. Reload to check that the history persists. Use **View** and **Delete** to test the other flows.

For development, run `npm run server` in one terminal and `npm run dev` in another. Open the URL printed by Vite. Its proxy forwards /api to port 3000.

## Tests

Run `npm test` to check sample inference, input validation, parity with scikit-learn, and the HTTP contract. For a real MongoDB integration test, set **TEST_MONGODB_URI** first; it creates and removes a uniquely named test database. On PowerShell with local MongoDB:

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017"
npm test
```

Optional retraining: install numpy and scikit-learn, then run `python tools/export.py path/to/Crop_recommendation.csv` using the dataset from the original repository. The script uses a fixed 80/20 split and 100 trees and regenerates the model and parity fixtures.

## Code0 development notes

CropWise started as an AI-assisted MERN adaptation. The log below records the CodeZero work completed after the initial build. It distinguishes CodeZero's output from checks of the source code.

| Activity | How CodeZero helped | Verification and outcome |
|---|---|---|
| Trace backend dependencies | In CodeZero's Files graph, selecting `server/app.js` showed `server/start.js` as a caller and `server/model.js` as a dependency. | The imports in [start.js](server/start.js) and [app.js](server/app.js) match the graph: startup loads the Express app, which imports validation and prediction. No code changed in this activity. |
| Diagnose Windows startup | CodeZero Chat checked the laptop's Node version and the npm scripts, and traced the startup failure to the optional `.env` flag. | I ran `node -v` in PowerShell and confirmed `v20.18.0`. CodeZero recommended running the existing scripts with Node 22.9 or newer. No code changed in this activity. |
| Add a malformed-JSON regression check | CodeZero edited [project.test.js](test/project.test.js) to send invalid JSON, require HTTP 400, and check that the recommendation list remains empty. | I ran `npm ci` and then `npm test` on Windows: 4 passed, 0 failed, and the optional real-MongoDB test was skipped on that machine. The new assertions run in the HTTP validation test. |

## Dependency security

The MongoDB Node.js driver is pinned to 7.9.1, which includes the fixes for [CVE-2026-126837](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) and [CVE-2026-126835](https://github.com/advisories/GHSA-c5cf-gf4q-92vj). After the upgrade, a separate check on Node.js 24 passed the production build, all five tests including MongoDB integration, and startup. The npm audit reported zero known vulnerabilities at the time of this check.

## Limitations

Model scores are not field accuracy, yield estimates, or professional planting advice. The demo uses manually entered readings and no live forecast or chatbot. History is shared across users of one instance; this local demo has no login. Do not expose it publicly with real user data without adding authentication and isolating each user's records. Use dummy data in screenshots.
