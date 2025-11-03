flowchart TD
    A[User visits page] --> B{Authenticated?}
    B -- Yes --> C[Upload PDF]
    B -- No --> D[Redirect to Sign in]
    C --> E[Call API parse PDF]
    E --> F{Text extracted?}
    F -- Yes --> G[Generate slides with AI]
    F -- No --> H[Perform OCR fallback]
    H --> G
    G --> I[Stream HTML slides to client]
    I --> J[Render slides preview]
    J --> K{Save presentation?}
    K -- Yes --> L[Save data to Supabase]
    K -- No --> M[Keep unsaved session]
    J --> N{Export presentation?}
    N -- PDF --> O[Export PDF via Puppeteer]
    N -- PPTX --> P[Export PPTX via pptxgenjs]