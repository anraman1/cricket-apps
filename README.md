# Cricket Score App

A simple cricket score capture web app that can be hosted on GitHub Pages.

## Files

- `index.html`
- `style.css`
- `script.js`
- `firebase-config.js`

## Features

- Team setup
- Runs, wides, no balls, wickets
- Overs and run rate
- Ball-by-ball history
- Undo last ball
- Complete Match button
- Completed match history
- Local browser save
- Firebase Firestore ready

## GitHub Pages

Upload all files to the root of the repo and enable GitHub Pages:

Settings → Pages → Deploy from a branch → main → /root

## Firebase setup

This app works without Firebase, but completed matches will only be saved in browser local storage.

To save completed matches in Firebase Firestore:

1. Go to Firebase Console.
2. Create a project.
3. Add a Web App.
4. Copy the Firebase config.
5. Open `firebase-config.js`.
6. Replace the placeholder values.
7. Change:

```js
const isFirebaseEnabled = false;
```

to:

```js
const isFirebaseEnabled = true;
```

8. Create Firestore Database.
9. For testing only, you can use temporary open rules:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

Do not keep open rules for production.

Completed matches are stored in the Firestore collection:

```text
completed_matches
```
