const util = require('util');
const sleep = util.promisify(setTimeout);

class LoginPage {
    constructor(page) {
        this.page = page;
    }

    async loginAdmin(url, login, password) {
        console.log(`> Navigating to Admin Login: ${url}`);
        await this.page.goto(url);
        await this.page.waitForLoadState('networkidle');
        console.log(`> Logging in with username: ${login}`);
        await this.page.locator('input[type="text"], input[name="login"], input[name="username"]').first().fill(login);
        await this.page.locator('input[type="password"], input[name="password"]').first().fill(password);
        await this.page.locator('button[type="submit"], button:has-text("Увійти")').first().click();
        await this.page.waitForLoadState('networkidle');
    }

    async loginJournal(url, phone, password) {
        console.log(`  > Opening Journal...`);
        await this.page.goto(url);
        await this.page.waitForLoadState('networkidle');
        console.log("  > Logging in to the journal...");
        await this.page.locator('input[type="text"], input[type="tel"]').first().fill(phone);
        await this.page.locator('input[type="password"]').first().fill(password);
        await this.page.locator('button[type="submit"], button:has-text("УВІЙТИ"), button:has-text("Увійти")').first().click();
        await this.page.waitForLoadState('networkidle');
    }
}

class TeacherPage {
    constructor(page) {
        this.page = page;
    }

    async getDirectorPhone(url) {
        console.log(`> Navigating to Teachers Page: ${url}`);
        await this.page.goto(url);
        await this.page.waitForLoadState('networkidle');
        console.log("> Looking for Director (Директор) phone number...");
        const directorRow = this.page.locator("tr", { hasText: "Директор" }).first();
        const eyeButtons = await directorRow.locator("svg, i, .icon-eye, button").all();
        for (const btn of eyeButtons) {
            if (await btn.isVisible()) {
                try {
                    await btn.click();
                    await sleep(1000);
                } catch (e) {}
            }
        }
        const rowText = await directorRow.innerText();
        const phoneMatch = rowText.match(/380\d{9}/);
        return phoneMatch ? phoneMatch[0] : null;
    }
}

class DirectorCabinetPage {
    constructor(page) {
        this.page = page;
    }

    async getAvailableYears(url) {
        console.log(`> Navigating to Director Cabinet: ${url}`);
        await this.page.goto(url);
        await this.page.waitForLoadState('networkidle');
        console.log("> Fetching available academic years...");
        const dropdown = this.page.locator('text="Поточний навчальний рік"').first();
        await dropdown.click();
        await sleep(1000);
        const optionsLocator = this.page.locator('li[role="option"]');
        const count = await optionsLocator.count();
        const years = [];
        for (let i = 0; i < count; i++) {
            years.push((await optionsLocator.nth(i).innerText()).trim());
        }
        await this.page.keyboard.press("Escape");
        await sleep(1000);
        return years;
    }

    async selectYear(year) {
        const dropdown = this.page.locator('text="Поточний навчальний рік"').first();
        await dropdown.click();
        await sleep(1000);
        await this.page.locator(`li[role="option"]:has-text("${year}")`).first().click();
        await sleep(1000);
        const saveBtn = this.page.locator('button:has-text("ЗБЕРЕГТИ")').first();
        if (await saveBtn.isVisible()) {
            await saveBtn.click();
            await sleep(2000);
        }
    }
}

class JournalReportsPage {
    constructor(page) {
        this.page = page;
    }

    async createJournals() {
        console.log("  > Navigating to 'Друк звітності' (Print Reports)...");
        await this.page.locator('text="Друк звітності"').first().click();
        await this.page.waitForLoadState('networkidle');
        await sleep(2000);
        await this._processClassJournals();
        await this._processIndividualJournals();
    }

    async _processClassJournals() {
        console.log("  > Processing 'Класний журнал'...");
        const classJournalDropdown = this.page.locator('xpath=(//*[contains(text(),"Обрати клас...")])[1]').first();
        if (await classJournalDropdown.isVisible()) {
            await classJournalDropdown.click();
            await sleep(1000);
            const classOptions = this.page.locator('li[role="option"]');
            const classCount = await classOptions.count();
            const classesToProcess = [];
            for (let i = 0; i < classCount; i++) {
                classesToProcess.push((await classOptions.nth(i).innerText()).trim());
            }
            await this.page.keyboard.press("Escape");
            await sleep(1000);
            for (const clsName of classesToProcess) {
                console.log(`    -> Forming class journal for: ${clsName}`);
                await classJournalDropdown.click();
                await sleep(1000);
                await this.page.locator(`li[role="option"]:has-text("${clsName}")`).first().click();
                await sleep(1000);
                const createBtn = this.page.locator('button:has-text("Створити журнал")').first();
                if (await createBtn.isVisible()) {
                    await createBtn.click();
                    await sleep(5000);
                }
            }
        }
    }

    async _processIndividualJournals() {
        console.log("  > Processing 'Журнал індивідуального навчання'...");
        const indivSection = this.page.locator('text="Журнал індивідуального навчання"').first();
        if (await indivSection.isVisible()) {
            let indivClassDropdown = this.page.locator('xpath=//span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div//input | //span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div//div[contains(text(), "Обрати клас...")]').first();
            if (!(await indivClassDropdown.isVisible())) {
                 indivClassDropdown = this.page.locator('text="Журнал індивідуального навчання"').locator('xpath=../following-sibling::div[1]//div[contains(@class, "select") or contains(text(), "Обрати")]').first();
            }
            if (await indivClassDropdown.isVisible()) {
                await indivClassDropdown.click();
                await sleep(1000);
                const indivClassOpt = this.page.locator('li[role="option"]');
                const indivClassCount = await indivClassOpt.count();
                const indivClasses = [];
                for (let i = 0; i < indivClassCount; i++) {
                    indivClasses.push((await indivClassOpt.nth(i).innerText()).trim());
                }
                await this.page.keyboard.press("Escape");
                await sleep(1000);
                for (const iCls of indivClasses) {
                    console.log(`    -> Selecting Class for Individual Journal: ${iCls}`);
                    await indivClassDropdown.click();
                    await sleep(1000);
                    await this.page.locator(`li[role="option"]:has-text("${iCls}")`).first().click();
                    await sleep(1000);
                    const studentDropdown = this.page.locator('xpath=//span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div[2]//div[contains(@class, "select")] | //span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div[2]//input').first();
                    if (await studentDropdown.isVisible()) {
                        await studentDropdown.click();
                        await sleep(1000);
                        const studentOpts = this.page.locator('li[role="option"]');
                        const studentCount = await studentOpts.count();
                        const students = [];
                        for (let n = 0; n < studentCount; n++) {
                             students.push((await studentOpts.nth(n).innerText()).trim());
                        }
                        await this.page.keyboard.press("Escape");
                        await sleep(1000);
                        for (const stud of students) {
                            console.log(`      -> Forming Individual Journal for student: ${stud}`);
                            await studentDropdown.click();
                            await sleep(1000);
                            await this.page.locator(`li[role="option"]:has-text("${stud}")`).first().click();
                            await sleep(1000);
                            const indivCreateBtn = this.page.locator('button:has-text("Створити індивідуальний журнал")').first();
                            if (await indivCreateBtn.isVisible()) {
                                await indivCreateBtn.click();
                                await sleep(5000);
                            } else {
                                 console.log(`      -> [WARNING] Create button not found for ${stud}`);
                            }
                        }
                    } else {
                         console.log(`    -> [WARNING] Student dropdown not found for class ${iCls}`);
                    }
                }
            }
        } else {
            console.log("  > Could not find 'Журнал індивідуального навчання' section.");
        }
    }
}

class ElectronicArchivePage {
    constructor(page) {
        this.page = page;
    }

    async verifyJournals(dashboardUrl, year) {
        console.log(`  > Navigating to Electronic Archive (Електронний архів) for year ${year}...`);
        await this.page.goto(dashboardUrl);
        await this.page.waitForLoadState('networkidle');
        await sleep(2000);
        
        console.log("  > Counting available classes on dashboard...");
        let dashboardClasses = await this.page.locator('.class-card, .dashboard-card, a[href*="/class/"], .school-class-item').all();
        if (dashboardClasses.length === 0) {
            dashboardClasses = await this.page.locator('div:has(> svg + span), div:has-text("учні:"), div.card').all();
        }
        const totalDashboardClasses = dashboardClasses.length;
        console.log(`  > [INFO] Estimated total classes on dashboard: ${totalDashboardClasses}`);
        
        const archiveBtn = this.page.locator('text="Електронний архів"').first();
        if (await archiveBtn.isVisible()) {
            await archiveBtn.click();
            await this.page.waitForLoadState('networkidle');
            await sleep(2000);
            
            const folder = this.page.locator(`folder-name:has-text("${year}"), text="${year}"`).first();
            if (await folder.isVisible()) {
                console.log(`    -> Opening archive folder for ${year}`);
                await folder.click();
                await this.page.waitForLoadState('networkidle');
                await sleep(2000);
                
                const categories = {
                    "Класний журнал": 0,
                    "Журнали індивідуального навчання": 0,
                    "Журнали обліку руху": 0,
                    "Журнали обліку пропущених і замінених уроків": 0,
                    "Журнали ГПД": 0,
                    "Other": 0
                };
                let currentCategory = "Класний журнал"; 
                const rows = await this.page.locator("tr").all();
                console.log(`    -> Verifying ${rows.length} items in the archive.`);
                
                for (const row of rows) {
                    let textContent = await row.innerText();
                    textContent = textContent.trim();
                    if (!textContent) continue;
                    let isHeader = false;
                    for (const cat of Object.keys(categories)) {
                        if (cat !== "Other" && textContent.toLowerCase().includes(cat.toLowerCase()) && textContent.length < cat.length + 20 && !textContent.toLowerCase().includes("сформовано")) {
                            currentCategory = cat;
                            isHeader = true;
                            break;
                        }
                    }
                    if (isHeader) continue;
                    if (textContent.toLowerCase().includes("сформовано") || textContent.toLowerCase().includes("оформлений")) {
                        categories[currentCategory]++;
                        const cleanText = textContent.replace(/\n/g, ' | ');
                        console.log(`       => [${currentCategory}] ${cleanText}`);
                    }
                }
                console.log("\n    ==================================================");
                console.log(`    Verification Summary for ${year}`);
                console.log("    ==================================================");
                console.log(`    * Dashboard Classes Count: ~${totalDashboardClasses}`);
                for (const [cat, count] of Object.entries(categories)) {
                    if (count > 0 || cat === "Класний журнал") {
                        console.log(`    * Generated ${cat}: ${count}`);
                    }
                }
                console.log("    ==================================================\n");
            } else {
                console.log(`    -> [WARNING] Folder for ${year} not found in Electronic Archive.`);
            }
        } else {
            console.log("  > [WARNING] 'Електронний архів' link not found in sidebar.");
        }
    }
}

module.exports = {
    LoginPage,
    TeacherPage,
    DirectorCabinetPage,
    JournalReportsPage,
    ElectronicArchivePage
};
