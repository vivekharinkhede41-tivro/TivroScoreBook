# Future Firebase Integration Guide

Version 1 of **Smart Cricket Scorebook** uses React state and browser `localStorage` via `src/services/storage/localStorageRepository.ts`. Firebase and payment services are **not** connected in this version.

## How to Add Firebase Later

1. **Install Firebase SDK** (`firebase`) and configure environment variables (`VITE_FIREBASE_*`) without hardcoding keys in components.
2. **Authentication**: Add a `FirebaseAuthContext` for scorer sign-in and pass the signed-in `user.uid` as the scope for tournaments and saved teams.
3. **Firestore Repository**: Implement `StorageRepository` (`src/services/storage/StorageRepository.ts`) using Firestore collections:
   - `users/{uid}/profile` — `ScorerProfile`
   - `users/{uid}/savedTeams/{teamId}` — `SavedTeam`
   - `users/{uid}/tournaments/{tournamentId}` — `Tournament`
   - `users/{uid}/tournaments/{tournamentId}/matches/{matchId}` — `Match` (with embedded `firstInnings` / `secondInnings` delivery arrays, or a `deliveries` subcollection for long matches)
4. **Swap Adapter**: Replace `storageRepository` inside `src/context/ScorebookContext.tsx` without changing any scoring UI or calculation logic in `src/utils/scoringEngine.ts`.
