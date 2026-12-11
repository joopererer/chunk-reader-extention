# Privacy Policy for ChunkReader

**Last updated:** December 2026 (v1.8.0)

ChunkReader processes reading data locally by default. It includes no analytics or tracking scripts. Optional online read-aloud sends the sentences needed for speech synthesis to the voice provider you choose.

## Local Storage Only
- All article text extraction happens locally inside your browser tab only when you explicitly activate the extension.
- Your reading preferences, reading progress, and bookmarked Markdown notes are saved in extension-local storage (`chrome.storage.local`). Online speech requests include the speech parameters listed below.
- Custom API keys are stored in extension-local storage and sent as a bearer credential only to the API origin associated with the saved key. The key field is hosted on an extension page. Saving an empty key for that origin removes the credential.

## Optional Online Speech

- Browser offline speech is the default. ChunkReader sends no speech requests in this mode.
- Microsoft Neural sends the sentence, voice and speed to Microsoft's Edge speech service when you preview or play with this engine.
- Custom API sends the text, configured model, voice and speed to your selected OpenAI-compatible endpoint. The endpoint and any upstream services it uses may retain submitted text or request metadata under their own policies.
- Requests are made when you start reading or preview a voice. Reading may also submit the next sentence before it is heard. Preview sends a built-in sample phrase. Audio is held temporarily in memory for playback and prefetching.

## Optional Kokoro Model Download

Selecting **Download offline voice pack** requests model weights and tokenizer data from Hugging Face or the mirror you selected. The download does not include article text or API keys. The extension stores the downloaded assets in browser CacheStorage. Speech synthesis uses local assets and does not send article text to the model host. **Clear cache** removes the downloaded model.

## Contact
If you have any questions about this privacy policy, please open an issue on our GitHub repository: [https://github.com/joopererer/ChunkReader/issues](https://github.com/joopererer/chunk-reader-extention/issues)
