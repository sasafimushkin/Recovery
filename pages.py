import time
import re
from playwright.sync_api import Page

class LoginPage:
    def __init__(self, page: Page):
        self.page = page

    def login_admin(self, url: str, login: str, password: str):
        print(f"> Navigating to Admin Login: {url}")
        self.page.goto(url)
        self.page.wait_for_load_state('networkidle')
        print(f"> Logging in with username: {login}")
        self.page.locator('input[type="text"], input[name="login"], input[name="username"]').first.fill(login)
        self.page.locator('input[type="password"], input[name="password"]').first.fill(password)
        self.page.locator('button[type="submit"], button:has-text("Увійти")').first.click()
        self.page.wait_for_load_state('networkidle')

    def login_journal(self, url: str, phone: str, password: str):
        print(f"  > Opening Journal...")
        self.page.goto(url)
        self.page.wait_for_load_state('networkidle')
        print("  > Logging in to the journal...")
        self.page.locator('input[type="text"], input[type="tel"]').first.fill(phone)
        self.page.locator('input[type="password"]').first.fill(password)
        self.page.locator('button[type="submit"], button:has-text("УВІЙТИ"), button:has-text("Увійти")').first.click()
        self.page.wait_for_load_state('networkidle')

class TeacherPage:
    def __init__(self, page: Page):
        self.page = page

    def get_director_phone(self, url: str):
        print(f"> Navigating to Teachers Page: {url}")
        self.page.goto(url)
        self.page.wait_for_load_state('networkidle')
        print("> Looking for Director (Директор) phone number...")
        director_row = self.page.locator("tr", has_text="Директор").first
        eye_buttons = director_row.locator("svg, i, .icon-eye, button").all()
        for btn in eye_buttons:
            if btn.is_visible():
                try:
                    btn.click()
                    time.sleep(1)
                except Exception:
                    pass
        row_text = director_row.inner_text()
        phone_matches = re.findall(r'380\d{9}', row_text)
        return phone_matches[0] if phone_matches else None

class DirectorCabinetPage:
    def __init__(self, page: Page):
        self.page = page

    def get_available_years(self, url: str):
        print(f"> Navigating to Director Cabinet: {url}")
        self.page.goto(url)
        self.page.wait_for_load_state('networkidle')
        print("> Fetching available academic years...")
        dropdown = self.page.locator('text="Поточний навчальний рік"').first
        dropdown.click()
        time.sleep(1)
        options_locator = self.page.locator('li[role="option"]')
        years = [options_locator.nth(i).inner_text().strip() for i in range(options_locator.count())]
        self.page.keyboard.press("Escape")
        time.sleep(1)
        return years

    def select_year(self, year: str):
        dropdown = self.page.locator('text="Поточний навчальний рік"').first
        dropdown.click()
        time.sleep(1)
        self.page.locator(f'li[role="option"]:has-text("{year}")').first.click()
        time.sleep(1)
        save_btn = self.page.locator('button:has-text("ЗБЕРЕГТИ")').first
        if save_btn.is_visible():
            save_btn.click()
            time.sleep(2)

class JournalReportsPage:
    def __init__(self, page: Page):
        self.page = page

    def create_journals(self):
        print("  > Navigating to 'Друк звітності' (Print Reports)...")
        self.page.locator('text="Друк звітності"').first.click()
        self.page.wait_for_load_state('networkidle')
        time.sleep(2)
        
        self._process_class_journals()
        self._process_individual_journals()

    def _process_class_journals(self):
        print("  > Processing 'Класний журнал'...")
        class_journal_dropdown = self.page.locator('xpath=(//*[contains(text(),"Обрати клас...")])[1]').first
        if class_journal_dropdown.is_visible():
            class_journal_dropdown.click()
            time.sleep(1)
            options = self.page.locator('li[role="option"]')
            classes = [options.nth(i).inner_text().strip() for i in range(options.count())]
            self.page.keyboard.press("Escape")
            time.sleep(1)
            for cls_name in classes:
                print(f"    -> Forming class journal for: {cls_name}")
                class_journal_dropdown.click()
                time.sleep(1)
                self.page.locator(f'li[role="option"]:has-text("{cls_name}")').first.click()
                time.sleep(1)
                create_btn = self.page.locator('button:has-text("Створити журнал")').first
                if create_btn.is_visible():
                    create_btn.click()
                    time.sleep(5)

    def _process_individual_journals(self):
        print("  > Processing 'Журнал індивідуального навчання'...")
        indiv_section = self.page.locator('text="Журнал індивідуального навчання"').first
        if indiv_section.is_visible():
            indiv_class_dropdown = self.page.locator('xpath=//span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div//input | //span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div//div[contains(text(), "Обрати клас...")]').first
            if not indiv_class_dropdown.is_visible():
                 indiv_class_dropdown = self.page.locator('text="Журнал індивідуального навчання"').locator('xpath=../following-sibling::div[1]//div[contains(@class, "select") or contains(text(), "Обрати")]').first

            if indiv_class_dropdown.is_visible():
                indiv_class_dropdown.click()
                time.sleep(1)
                indiv_opts = self.page.locator('li[role="option"]')
                classes = [indiv_opts.nth(i).inner_text().strip() for i in range(indiv_opts.count())]
                self.page.keyboard.press("Escape")
                time.sleep(1)
                for i_cls in classes:
                    print(f"    -> Selecting Class for Individual Journal: {i_cls}")
                    indiv_class_dropdown.click()
                    time.sleep(1)
                    self.page.locator(f'li[role="option"]:has-text("{i_cls}")').first.click()
                    time.sleep(1)
                    
                    student_dropdown = self.page.locator('xpath=//span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div[2]//div[contains(@class, "select")] | //span[contains(text(), "Журнал індивідуального навчання")]/ancestor::div[1]/following-sibling::div[2]//input').first
                    if student_dropdown.is_visible():
                        student_dropdown.click()
                        time.sleep(1)
                        student_opts = self.page.locator('li[role="option"]')
                        students = [student_opts.nth(n).inner_text().strip() for n in range(student_opts.count())]
                        self.page.keyboard.press("Escape")
                        time.sleep(1)
                        for stud in students:
                            print(f"      -> Forming Individual Journal for student: {stud}")
                            student_dropdown.click()
                            time.sleep(1)
                            self.page.locator(f'li[role="option"]:has-text("{stud}")').first.click()
                            time.sleep(1)
                            indiv_create_btn = self.page.locator('button:has-text("Створити індивідуальний журнал")').first
                            if indiv_create_btn.is_visible():
                                indiv_create_btn.click()
                                time.sleep(5)
                            else:
                                 print(f"      -> [WARNING] Create button not found for {stud}")
                    else:
                         print(f"    -> [WARNING] Student dropdown not found for class {i_cls}")
        else:
             print("  > Could not find 'Журнал індивідуального навчання' section.")

class ElectronicArchivePage:
    def __init__(self, page: Page):
        self.page = page

    def verify_journals(self, dashboard_url: str, year: str):
        print(f"  > Navigating to Electronic Archive (Електронний архів) for year {year}...")
        self.page.goto(dashboard_url)
        self.page.wait_for_load_state('networkidle')
        time.sleep(2)
        
        print("  > Counting available classes on dashboard...")
        dashboard_classes = self.page.locator('.class-card, .dashboard-card, a[href*="/class/"], .school-class-item').all()
        if not dashboard_classes:
            dashboard_classes = self.page.locator('div:has(> svg + span), div:has-text("учні:"), div.card').all()
        total_dashboard_classes = len(dashboard_classes)
        print(f"  > [INFO] Estimated total classes on dashboard: {total_dashboard_classes}")
        
        archive_btn = self.page.locator('text="Електронний архів"').first
        if archive_btn.is_visible():
            archive_btn.click()
            self.page.wait_for_load_state('networkidle')
            time.sleep(2)
            
            folder = self.page.locator(f'folder-name:has-text("{year}"), text="{year}"').first
            if folder.is_visible():
                print(f"    -> Opening archive folder for {year}")
                folder.click()
                self.page.wait_for_load_state('networkidle')
                time.sleep(2)
                
                categories = {
                    "Класний журнал": 0,
                    "Журнали індивідуального навчання": 0,
                    "Журнали обліку руху": 0,
                    "Журнали обліку пропущених і замінених уроків": 0,
                    "Журнали ГПД": 0,
                    "Other": 0
                }
                current_category = "Класний журнал"
                rows = self.page.locator("tr").all()
                print(f"    -> Verifying {len(rows)} items in the archive.")
                for row in rows:
                    text_content = row.inner_text().strip()
                    if not text_content: continue
                    is_header = False
                    for cat in categories.keys():
                        if cat != "Other" and cat.lower() in text_content.lower() and len(text_content) < len(cat) + 20 and "сформовано" not in text_content.lower():
                            current_category = cat
                            is_header = True
                            break
                    if is_header: continue
                    if "сформовано" in text_content.lower() or "оформлений" in text_content.lower():
                        categories[current_category] += 1
                        clean_text = text_content.replace('\n', ' | ')
                        print(f"       => [{current_category}] {clean_text}")

                print("\n    ==================================================")
                print(f"    Verification Summary for {year}")
                print("    ==================================================")
                print(f"    * Dashboard Classes Count: ~{total_dashboard_classes}")
                for cat, count in categories.items():
                    if count > 0 or cat == "Класний журнал":
                        print(f"    * Generated {cat}: {count}")
                print("    ==================================================\n")
            else:
                print(f"    -> [WARNING] Folder for {year} not found in Electronic Archive.")
        else:
            print("  > [WARNING] 'Електронний архів' link not found in sidebar.")
