# BikinPPT.ai App Flow Document

## Onboarding and Sign-In/Sign-Up

When a new visitor arrives at BikinPPT.ai, they land on a clean and friendly homepage that briefly explains the service of converting user documents into web-based presentations. From there, the user can click a clearly labeled “Get Started” button that takes them to the sign-up form. The sign-up process is managed by Clerk and offers multiple options: an email and password form, as well as social login buttons for Google or GitHub. After entering a valid email address and password or approving a social login, the user receives an email confirmation link if using email sign-up. Once confirmed, the user is redirected to the main dashboard.

If the user already has an account, they can click a “Sign In” link on the homepage, which opens Clerk’s sign-in widget. After entering credentials or using social login, they are sent directly to their personal dashboard. If a user forgets their password, a “Forgot Password?” link is available on the sign-in form. Clicking it prompts the user to enter their email address again, triggering a reset email with a secure link that brings them to a page where they can set a new password. After resetting, the user returns to the sign-in form and can log in with their new credentials. Signing out is possible from any page by clicking the user avatar in the header and selecting “Sign Out,” which returns the visitor to the homepage.

## Main Dashboard or Home Page

Once signed in, the user sees the main dashboard. At the top, there is a header bar with the application logo on the left and a profile menu on the right, which includes the user avatar and options for settings and signing out. Below the header, the dashboard displays a central area with a file upload module and an optional text area for user instructions. The left side of the screen hosts a collapsible navigation bar that allows quick access to the “New Presentation” page, “My Presentations” list, and “Account Settings.” A theme toggle button appears in the header to switch between light and dark modes.

From this home view, the user can upload a PDF or image-based document, type any special instructions for the AI, and then click a prominent “Generate Presentation” button. They can also click the “My Presentations” link in the side navigation to view a list of previously generated presentations. Each item in that list is shown as a card with a thumbnail and a title, and clicking a card takes the user to a detailed view of that specific presentation.

## Detailed Feature Flows and Page Transitions

When the user clicks “Generate Presentation,” the app navigates to a dedicated generation page. This page shows a streaming preview of slides as the backend processes the document. Under the hood, the file is uploaded to Supabase Storage, and the API route on the server extracts text using PDF parsing or falls back on OCR for scanned images. The AI prompt is constructed with the extracted content and any user notes. As the AI generates each slide’s HTML with Tailwind CSS classes, the client displays the slide in real time in a scrollable preview pane.

After the streaming completes, the user sees two action buttons: “Export as PDF” and “Export as PPTX.” Selecting “Export as PDF” triggers a server-side Puppeteer process that converts the slide preview into a downloadable PDF. Selecting “Export as PPTX” calls an API endpoint that uses a library like pptxgenjs and the AI’s structured JSON output to build and download a native PowerPoint file. Once the file generation finishes, the download begins automatically, and the user remains on the same preview page in case they want to regenerate or refine with new instructions.

Clicking “My Presentations” in the side navigation brings the user to a gallery page. Each gallery item shows the title, creation date, and a small preview image. The user can click a gallery item to revisit the detailed presentation view, where they can regenerate, export again, or delete the presentation. When deleting, the app asks for confirmation and then removes the record from the database and the stored files from Supabase.

## Settings and Account Management

From any page, the user can open the profile menu in the header and select “Account Settings.” This page lets the user update their name, email address, and password. If the user signed up with social login, the password fields are hidden and replaced with an option to add a password for direct email sign-in. Notification preferences appear on the same page, allowing the user to toggle email updates for new features or reminders about unfinished presentations. Changes are saved with a single “Update Profile” button, after which the app displays a brief success message and returns the user to the dashboard.

If the application offers subscription tiers, the billing section is embedded in the settings page. There, the user can view their current plan, change to a higher or lower tier, and update payment information through a secure form. After saving billing changes, the user sees a confirmation banner. A link to billing history opens a modal showing past invoices.

## Error States and Alternate Paths

If a user uploads a file that is too large or in an unsupported format, the file upload module displays a clear error message above the input area and highlights the issue in red. The user can then choose a different file. During generation, if the network connection fails, a full-page overlay appears saying “Connection lost. Please check your internet and try again,” together with a “Retry” button. If the AI service returns an invalid response or times out, the generation page shows a fallback message explaining that something went wrong with the AI engine and provides a “Regenerate” button. For unauthorized access attempts—such as manually typing in a presentation ID that does not belong to the signed-in user—the app shows a styled “Access Denied” page with a link back to the dashboard.

## Conclusion and Overall App Journey

A typical user starts on the public homepage, creates an account, and then arrives at the main dashboard. From there, they upload a document, add any special instructions, and watch the AI generate a slide-by-slide preview. Once satisfied, they export their presentation as a PDF or PPTX. They can return to “My Presentations” at any time to view past work, regenerate or delete it. If they need to update their profile, change billing details, or modify notifications, they use the account settings page. Throughout the app, error messages and recovery options guide them smoothly back to productive work. This flow ensures that users can go from sign-up to a finished presentation quickly and without losing track of any key step.