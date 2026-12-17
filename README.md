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

## CodeZero development experience

CropWise began as an AI-assisted MERN adaptation of my earlier crop recommendation project. I then used CodeZero in VS Code to understand the backend, diagnose a Windows setup issue, and add a regression check. I used the graph for exploration and Chat for specific tasks, then checked the results rather than assuming the suggestions were correct.

### 1. Understand the backend with the Files graph

I added the CropWise Git clone to CodeZero and opened **Graph → Files**. Selecting `server/app.js` showed that `server/start.js` depends on it and that it depends on `server/model.js`. The imports in [start.js](server/start.js) and [app.js](server/app.js) match the graph: startup creates the Express app, and the app calls the model module for validation and prediction. This was an exploration task; it did not change the code.

### 2. Diagnose the Windows startup error

The frontend built successfully, but `npm start` failed with `node: bad option: --env-file-if-exists=.env`. I asked CodeZero Chat to inspect the Node version and the npm scripts without editing files. It identified that the startup scripts use an option missing from Node 20.18.0 and recommended Node 22.9 or newer. I ran `node -v` separately to confirm the old version. After upgrading to Node 26.15.0, I rebuilt and started the updated app on Windows, then confirmed that a sample recommendation was still in history after refreshing the page.

### 3. Add a regression check for malformed JSON

I asked CodeZero to change only [test/project.test.js](test/project.test.js) and check that badly formed JSON is rejected before a recommendation is saved. It added a POST with an invalid JSON body, asserted **HTTP 400**, then checked that a GET still returned an empty history. I reviewed the diff and ran `npm ci` and `npm test` in my Windows clone: **4 passed, 0 failed**, with the optional real-MongoDB test skipped in that run.

## Dependency security

The MongoDB Node.js driver is pinned to 7.9.1, which includes the fixes for [CVE-2026-126837](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) and [CVE-2026-126835](https://github.com/advisories/GHSA-c5cf-gf4q-92vj). After the upgrade, a separate check on Node.js 24 passed the production build, all five tests including MongoDB integration, and startup. The npm audit reported zero known vulnerabilities at the time of this check.

## Limitations

Model scores are not field accuracy, yield estimates, or professional planting advice. The demo uses manually entered readings and no live forecast or chatbot. History is shared across users of one instance; this local demo has no login. Do not expose it publicly with real user data without adding authentication and isolating each user's records. Use dummy data in screenshots.
