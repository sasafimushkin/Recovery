const { chromium } = require('playwright');
const util = require('util');
const readline = require('readline');
const sleep = util.promisify(setTimeout);
const { LoginPage, TeacherPage, DirectorCabinetPage, JournalReportsPage, ElectronicArchivePage } = require('./pages');

// --- Configuration ---
const ADMIN_URL = "https://manage-recovery.eschool-ua.com/";
const JOURNAL_URL = "https://recovery.eschool-ua.com/#/";
const IMMUTABLE_PASSWORD = "sPLASHsh!_294";

async function run(schoolId, adminLogin, fallbackPhone) {
    console.log(`Starting Playwright automation for School ID: ${schoolId}...`);

    const browser = await chromium.launch({ headless: false, slowMo: 500 });
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const adminPage = await context.newPage();

    try {
        // 1. Login to Admin Page
        const loginPage = new LoginPage(adminPage);
        await loginPage.loginAdmin(ADMIN_URL, adminLogin, IMMUTABLE_PASSWORD);

        // 2. Extract Director's Phone Number
        const teacherPageUrl = `https://manage-recovery.eschool-ua.com/school/${schoolId}/teacher`;
        const teacherPage = new TeacherPage(adminPage);
        let directorPhone = await teacherPage.getDirectorPhone(teacherPageUrl);
        
        if (directorPhone) {
            console.log(`> [SUCCESS] Found Director phone: ${directorPhone}`);
        } else {
            directorPhone = fallbackPhone;
            console.log(`> [WARNING] Could not find phone in row text. Using fallback phone: ${directorPhone}`);
        }

        // 3. Iterate over Academic Years in Director Cabinet
        const directorCabinetUrl = `https://manage-recovery.eschool-ua.com/school/${schoolId}/director`;
        const cabinetPage = new DirectorCabinetPage(adminPage);
        const years = await cabinetPage.getAvailableYears(directorCabinetUrl);
        console.log(`> Found ${years.length} years: `, years);
        
        for (const year of years) {
            console.log(`\n==================================================`);
            console.log(`Processing Academic Year: ${year}`);
            console.log(`==================================================`);

            await cabinetPage.selectYear(year);

            // 4. Auth to Journal
            console.log(`  > Opening Journal for year ${year} in a new tab...`);
            const journalPageInstance = await context.newPage();
            const journalLogin = new LoginPage(journalPageInstance);
            await journalLogin.loginJournal(JOURNAL_URL, directorPhone, IMMUTABLE_PASSWORD);
            console.log(`  > [SUCCESS] Logged into Journal for year ${year}`);
            
            // 5. Form Journals (Друк звітності)
            try {
                const reportsPage = new JournalReportsPage(journalPageInstance);
                await reportsPage.createJournals();
            } catch (e) {
                console.log(`  > [ERROR] Failed to form journals for year ${year}: ${e.message}`);
            }
            
            console.log("  > Closing journal tab...");
            await journalPageInstance.close();
            await sleep(1000);
            
            // 6. Check Electronic Archive
            try {
                const dashboardUrl = `https://manage-recovery.eschool-ua.com/school/${schoolId}`;
                const archivePage = new ElectronicArchivePage(adminPage);
                await archivePage.verifyJournals(dashboardUrl, year);
            } catch (e) {
                console.log(`  > [ERROR] Failed to check Electronic Archive for year ${year}: ${e.message}`);
            }

            console.log("  > Moving to next year...");
        }

    } catch (e) {
        console.log(`\n[ERROR] An error occurred during automation: ${e.message}`);
    } finally {
        console.log("\nAutomation complete. Closing browser.");
        await browser.close();
    }
}

// Ensure the script can pull arguments from the command line
const args = process.argv.slice(2);
let schoolId = null;
let adminLogin = null;
let fallbackPhone = null;

for (let i = 0; i < args.length; i++) {
    if (args[i] === "--school-id" && i + 1 < args.length) {
        schoolId = args[i + 1];
    }
    if (args[i] === "--admin-login" && i + 1 < args.length) {
        adminLogin = args[i + 1];
    }
    if (args[i] === "--fallback-phone" && i + 1 < args.length) {
        fallbackPhone = args[i + 1];
    }
}

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const askQuestion = (query) => new Promise(resolve => rl.question(query, resolve));

async function main() {
    if (!schoolId) {
        let answer = await askQuestion("Enter School ID (e.g. 4362): ");
        schoolId = answer.trim();
    }
    if (!schoolId) {
        console.error("Error: School ID is required!");
        process.exit(1);
    }

    if (!adminLogin) {
        const defaultAdmin = `admin${schoolId}`;
        let answer = await askQuestion(`Enter Admin Login [${defaultAdmin}]: `);
        adminLogin = answer.trim();
        if (!adminLogin) {
            adminLogin = defaultAdmin;
        }
    }

    if (!fallbackPhone) {
        let answer = await askQuestion("Enter Fallback Phone [380987564215]: ");
        fallbackPhone = answer.trim();
        if (!fallbackPhone) {
            fallbackPhone = "380987564215";
        }
    }

    rl.close();
    await run(schoolId, adminLogin, fallbackPhone);
}

main();
