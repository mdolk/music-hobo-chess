# music-hobo-chess

A static Spotify-powered music guessing game board played by a red team and a blue team.

## Requirements

- A Spotify account with **Premium** (required by Spotify for browser playback).
- A Spotify app Client ID from the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
- HTTPS hosting. GitHub Pages works with a free GitHub account when the repository is public.

## Repository layout

- Folder `./site/` contains files published to GitHub Pages using GitHub Actions.
- Folder `./scripts/` contains utilities for working with question data.  


# Application code requirements

- The application is a single page HTML/JavaScript application.
- All the application code exists in `./site/` and subfolders.
- The application connects to Spotify and plays songs in the browser, it does not remote control
  an external spotify player.
- All code and JSON properties etc. are in English.
- All UI text is stored in external files depending on language to make it possible to translate
  the application to more languages.
- Where possible prefer using explicit state machines for GUI components rather than a collection
  of boolean flags.

## Application screens

- When the application starts a configuration screen is displayed with the following content:
  - A language select button to select the application language.
  - Another language select button to select from which language the questions are picked.
  - An input box where the user have to enter their Spotify app Client ID.
  - The application should remember the client ID in persistent cookie or local storage. 
  - A "Connect to Spotify" button.
  - A hint area to the help user on how to create the Spotify application:
    - Text/label: "Create a Spotify app in the Developer Dashboard, then add this exact redirect URI:"
    - Read-only text area with deployed URI, e.g. "https://mdolk.github.io/music-hobo-chess/" and a 
      "Copy" button to copy the URI to the clipboard.
    - When user is successfully connected the Game board is displayed. 

## Game board

- The game board consist of a grid of 5x5 tiles, each row are questions from the same category.
- The question category title is displayed to the left of each row of tiles.
- 5 question categories are randomly selected from the chosen language question data.
- For each category in play tiles are created for all the questions in the categoy:
  - Each tile has a unique question.
  - Each tile has a reference to the category from which it was selected.
  - Each tile can be in one of the play states: UNUSED (initial state), PLACED, DISCARDED.
  - Each tile can be in one of the claim states: UNCLAIMED (initial state), BLUE_CLAIM, RED_CLAIM, BLUE_LOCK, RED_LOCK.
  - Each tile can be in one of question states: UNANSWERED (initial state), ANSWERED.
- For each category in play select 5 random tiles and place them in a row on the grid.
- When placing a tile on the board the tile's play state is updated to PLACED.
- The look of the tile depend on its claim state.
  - All tiles should have a white boarder with rounder corners.
  - UNCLAIMED: Gray tile with white question mark.
  - BLUE_CLAIM: Blue tile with white question mark.
  - RED_CLAIM: Red tile with white question mark.
  - BLUE_LOCK: Blue tile with star. The star is blue with white boarder.
  - RED_LOCK: Red tile with star. The star is red with a white boarder.
- The user can click on any tile to open a modal dialog with the following sections from top to bottom:
  - Claim status and question section:
    - Current tile's claim state is displayed with an icon with the same look as the tile
      described above. The icon is smaller than the tile on the game board.
    - The question text.
  - Answer section when question state is ANSWERED:
    - Song's icon from
    - Song title and artist.
    - The question answer text.
    - A "Challange" button:
      - The button is only enabled if the current tile's claim state is BLUE_CLAIM or RED_CLAIM.
      - The button is only enabled if there are any UNUSED tiles in the same category.
      - A new UNUSED tile from the same category is randomly selected.
      - The selected tile's claim status is updated to the value of the current tile's value.
      - The current tiles play status is updated to DISCARDED.
      - The selected tile replaces the old tiles place on the game board and in the modal dialog. 
  - Answer section when question state is UNANSWERED:
    - Button "Show multiple choices" : Opens a new modal dialog with the multiple choices for the 
    - question.
    - Button "Reveal answer": Changes the tile question state to ANSWERED.
  - Player control section:
      - Tracking slider following the song progress as it plays.
      - Left of the tracker there is a pause button.
      - The pause button is a square button with icon only with, no text.
      - When pause button is pressed the music is paused and button turns into a play button to 
        continue playing the music.
      - At the end of the song the music should stop, no new song should start playing.
  - Claim buttons sections:
    - A row of button with no text, only icons.
    - Blue claim button: Blue star icon. Change claim status to BLUE_CLAIM when pressed.
    - Blue lock button: Blue star icon. CHange claim status to BLUE_LOCK when pressed.
    - Red claim button: Blue star icon. Change claim status to RED_CLAIM when pressed.
    - Red lock button: Blue star icon. Change claim status to RED_LOCK when pressed.
    - Unclaim button: Change the claim status to UNANSWERED and selects a new random
    - Pressing any button closes the modal dialog.
  - When a tile with question state UNANSWERED is opened the question's song plays automatically.
  - Pressing ESC stops the music from playing and closes the modal dialog.

## Question category data files.

- Each question category is stored in a JSON file.
- An example category may be "One Hit Wonders".
- The JSON files are stored in subfolders depending on the language used for the questions, e.g
  `./site/questions/SE/` for questions in the swedish language.
- Each category should have at least 10 question entities.
- Each question entity should have the following JSON properties:
  - "spotifyUri": The Spotify URI to play the song.
  - "title": The song's title.
  - "artist": The song's artist. 
  - "question" : The trivia question text.
  - "answer" : The correct answer.
  - "triviaSourceUrl" : The URL to the source of the question trivia.
  - "triviaComment" : (optional) Any comment found during question research that may be useful to
    the user.
- Each question should have 5 multiple choices with only one correct answer.
- The JSON files should be obfuscated using xor base-64 encoding to avoid to accidentally revealing
  the question an answer while looking at the JSON files.


## Initial version
- Create application as described in this file.
- UI language should be swedish (SE) for the initial version.
- Create 5 placeholder question categories to test application in swedish (SE).
- Create a GitHub Actions pipeline to deploy the application.
