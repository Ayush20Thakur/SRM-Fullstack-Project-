# SRM Full Stack Engineering Challenge

Production-ready submission for the SRM Full Stack Engineering Challenge with:

- A Node.js + Express backend exposing `POST /bfhl`
- A React + Vite frontend for testing the API visually
- Dynamic identity fields through environment variables
- Configurable API URL and CORS for deployment
- Automated tests covering evaluator-sensitive edge cases

## Final Folder Structure

```text
Bajaj Project/
|-- backend/
|   |-- .env.example
|   |-- config.js
|   |-- index.js
|   |-- package.json
|   |-- routes/
|   |   `-- bfhl.js
|   |-- tests/
|   |   `-- bfhl.test.js
|   `-- utils/
|       `-- bfhlProcessor.js
|-- frontend/
|   |-- .env.example
|   |-- index.html
|   |-- package.json
|   |-- vite.config.js
|   `-- src/
|       |-- App.jsx
|       |-- main.jsx
|       |-- styles.css
|       `-- components/
|           |-- EdgeInputForm.jsx
|           |-- HierarchyCard.jsx
|           |-- JsonViewer.jsx
|           |-- ResponseListCard.jsx
|           |-- SummaryPanel.jsx
|           `-- TreeNode.jsx
|-- .gitignore
`-- README.md
```

## Backend Highlights

The backend is split into the requested modular processing stages in [backend/utils/bfhlProcessor.js](<C:/Users/Vivtus/Desktop/Bajaj Project/backend/utils/bfhlProcessor.js>):

- `validateInput()`
- `processDuplicates()`
- `enforceSingleParent()`
- `buildGraph()`
- `findRoots()`
- `detectCycle()`
- `buildTree()`
- `calculateDepth()`
- `generateSummary()`

The implementation covers:

- Trimmed whitespace handling
- Invalid format rejection
- Self-loop rejection
- Duplicate edge tracking once only
- First-parent-wins behavior
- Lexicographic fallback root for pure cycles
- Multiple independent hierarchies
- Empty `tree` plus `has_cycle: true` for cyclic components
- Depth as node-count, not edge-count

## Frontend Highlights

The frontend in [frontend/src/App.jsx](<C:/Users/Vivtus/Desktop/Bajaj Project/frontend/src/App.jsx>) and `components/` includes:

- Input textarea for comma-separated or multi-line edges
- Loading state with disabled submit button
- User-friendly API error banner
- Separate visual sections for `invalid_entries` and `duplicate_edges`
- Tree view cards for each hierarchy
- `Copy JSON`, `Clear Input`, and `Load Sample Data` actions
- Configurable endpoint through `VITE_API_URL`

## Environment Configuration

### Backend `.env`

Copy [backend/.env.example](<C:/Users/Vivtus/Desktop/Bajaj Project/backend/.env.example>) to `backend/.env` and set:

```env
PORT=3000
USER_FULL_NAME=Your Full Name
USER_DOB_DDMMYYYY=17091999
USER_EMAIL=your.college@email.edu
USER_COLLEGE_ROLL_NUMBER=21CS1001
CORS_ALLOWED_ORIGINS=*
```

Notes:

- `user_id` is generated dynamically as `fullname_ddmmyyyy`
- `CORS_ALLOWED_ORIGINS=*` allows all origins
- You can restrict CORS with a comma-separated list such as `https://your-frontend.vercel.app`

### Frontend `.env`

Copy [frontend/.env.example](<C:/Users/Vivtus/Desktop/Bajaj Project/frontend/.env.example>) to `frontend/.env` and set:

```env
VITE_API_URL=https://your-backend-url/bfhl
```

This is the full backend endpoint, not just the base domain.

## Local Setup

### 1. Install backend dependencies

```bash
cd backend
npm install
```

### 2. Install frontend dependencies

```bash
cd ../frontend
npm install
```

### 3. Start the backend

```bash
cd ../backend
npm run dev
```

### 4. Start the frontend

```bash
cd ../frontend
npm run dev
```

## API Contract

### Endpoint

```http
POST /bfhl
Content-Type: application/json
```

### Request

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

### Final API Response Example

```json
{
  "user_id": "johndoe_17091999",
  "email_id": "john.doe@college.edu",
  "college_roll_number": "21CS1001",
  "hierarchies": [
    {
      "root": "A",
      "tree": {
        "A": {
          "B": {
            "D": {}
          },
          "C": {}
        }
      },
      "depth": 3
    }
  ],
  "invalid_entries": [],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 0,
    "largest_tree_root": "A"
  }
}
```

## Edge-Case Test Cases

### 1. Multi-parent

```json
{
  "data": ["A->D", "B->D", "D->E"]
}
```

Expected behavior:

- `A->D` is kept
- `B->D` is silently ignored by `enforceSingleParent()`
- The result is a single tree rooted at `A`

### 2. Pure cycle with no natural root

```json
{
  "data": ["X->Y", "Y->Z", "Z->X"]
}
```

Expected behavior:

- `root` becomes `"X"`
- `tree` becomes `{}`
- `has_cycle` is present and `true`

### 3. Duplicate edges

```json
{
  "data": ["A->B", "A->B", "A->B"]
}
```

Expected behavior:

- `duplicate_edges` is `["A->B"]`

### 4. Whitespace trimming

```json
{
  "data": [" A->B ", " B->C "]
}
```

Expected behavior:

- Both entries are treated as valid after trimming

### 5. Self-loop

```json
{
  "data": ["A->A"]
}
```

Expected behavior:

- `invalid_entries` is `["A->A"]`

### 6. Mixed evaluator-style payload

```json
{
  "data": [
    "A->B",
    "A->C",
    "B->D",
    "C->E",
    "E->F",
    "X->Y",
    "Y->Z",
    "Z->X",
    "P->Q",
    "Q->R",
    "G->H",
    "G->H",
    "G->I",
    "hello",
    "1->2",
    "A->"
  ]
}
```

Expected summary:

```json
{
  "total_trees": 3,
  "total_cycles": 1,
  "largest_tree_root": "A"
}
```

## Automated Verification

Run the backend tests:

```bash
cd backend
npm test
```

Build the frontend:

```bash
cd frontend
npm run build
```

The current suite verifies:

- invalid input handling
- duplicate processing
- single-parent enforcement
- pure-cycle fallback roots
- cyclic groups with descendants
- depth calculation
- summary tiebreakers
- empty input
- malformed JSON handling
- final API response shape

## Deployment Instructions

### Backend on Render

1. Push the repository to GitHub.
2. Create a new Render Web Service.
3. Set `Root Directory` to `backend`.
4. Set `Build Command` to `npm install`.
5. Set `Start Command` to `npm start`.
6. Add environment variables:
   - `PORT=3000`
   - `USER_FULL_NAME=Your Full Name`
   - `USER_DOB_DDMMYYYY=17091999`
   - `USER_EMAIL=your.college@email.edu`
   - `USER_COLLEGE_ROLL_NUMBER=21CS1001`
   - `CORS_ALLOWED_ORIGINS=https://your-frontend.vercel.app`
7. Deploy and verify `https://your-render-service.onrender.com/bfhl`.

### Frontend on Vercel

1. Import the repository into Vercel.
2. Set `Root Directory` to `frontend`.
3. Use the `Vite` framework preset.
4. Add:
   - `VITE_API_URL=https://your-render-service.onrender.com/bfhl`
5. Deploy and verify the form submission flow.

## Submission Notes

- Replace the sample identity values with your real challenge details before final submission.
- The code is structured to be deployed without source edits; only environment values need updating.
- The frontend contains no hardcoded localhost API dependency.
- The backend reads `PORT` from the environment and is ready for Render-style hosting.
