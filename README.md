# Recovery Data Project
Automation project to restore journal data for past years.

## Prerequisites

### Python Setup
1. Ensure you have Python installed.
2. Install the necessary Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Install the Playwright browsers for Python:
   ```bash
   playwright install chromium
   ```

### JavaScript Setup
1. Ensure you have Node.js installed.
2. Install the Node dependencies:
   ```bash
   npm install
   ```
3. Playwright browsers should download automatically with npm install, or run `npx playwright install chromium`.

## Usage
You can run the script using your preferred language without providing any arguments, and it will interactively prompt you for the data!

### Python
```bash
python main.py
```

### JavaScript (Node.js)
```bash
node main.js
```

### Interactive Prompts & Default Values

When you launch the script, it will ask for:
1. **School ID**: The 4+ digit school identifier (e.g. `4362`).
2. **Admin Login**: Automatically suggests `admin<school_id>` (e.g., `admin4362`). **Just hit Enter to accept this default!**
3. **Fallback Phone**: Automatically suggests `380987564215`. **Just hit Enter to accept this default!**

### Optional CLI Arguments
If you prefer not to use the interactive prompts, you can bypass them by passing the arguments directly via the command line:
- `--school-id`: The 4+ digit school identifier.
- `--admin-login`: Provide a custom admin login.
- `--fallback-phone`: Provide a fallback phone number.

**Python bypass example:**
```bash
python main.py --school-id "4362" --admin-login "custom_admin" --fallback-phone "380123456789"
```

**JavaScript bypass example:**
```bash
node main.js --school-id "4362" --admin-login "custom_admin" --fallback-phone "380123456789"
```

## How it works
1. Opens the admin dashboard and logs in using the provided credentials.
2. Navigates to the Teachers page, searches for the director ("Директор"), clicks the "eye" icon to reveal the phone number, and extracts it via Regex pattern.
3. Opens the Director Cabinet, iterates through every available "academic year" in the dropdown, and saves the setting.
4. For *every year*, it opens a new tab to the journal URL and logs in using the extracted phone number and password.
