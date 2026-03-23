from playwright.sync_api import sync_playwright
import argparse
import time
from pages import LoginPage, TeacherPage, DirectorCabinetPage, JournalReportsPage, ElectronicArchivePage

# --- Configuration ---
ADMIN_URL = "https://manage-recovery.eschool-ua.com/"
JOURNAL_URL = "https://recovery.eschool-ua.com/#/"
IMMUTABLE_PASSWORD = "sPLASHsh!_294"

def run(school_id, admin_login, fallback_phone):
    print(f"Starting Playwright automation for School ID: {school_id}")
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False, slow_mo=500)
        context = browser.new_context(viewport={"width": 1280, "height": 720})
        admin_page = context.new_page()

        try:
            # 1. Login to Admin Page
            login_page = LoginPage(admin_page)
            login_page.login_admin(ADMIN_URL, admin_login, IMMUTABLE_PASSWORD)

            # 2. Extract Director's Phone Number
            teacher_page_url = f"https://manage-recovery.eschool-ua.com/school/{school_id}/teacher"
            teacher_page = TeacherPage(admin_page)
            director_phone = teacher_page.get_director_phone(teacher_page_url) or fallback_phone
            
            if director_phone != fallback_phone:
                print(f"> [SUCCESS] Found Director phone: {director_phone}")
            else:
                print(f"> [WARNING] Could not find phone in row text. Using fallback phone: {director_phone}")

            # 3. Iterate over Academic Years in Director Cabinet
            cabinet_page = DirectorCabinetPage(admin_page)
            director_cabinet_url = f"https://manage-recovery.eschool-ua.com/school/{school_id}/director"
            years = cabinet_page.get_available_years(director_cabinet_url)
            print(f"> Found {len(years)} years: ", years)

            for year in years:
                print(f"\n==================================================")
                print(f"Processing Academic Year: {year}")
                print(f"==================================================")

                cabinet_page.select_year(year)

                # 4. Auth to Journal
                print(f"  > Opening Journal for year {year} in a new tab...")
                journal_page_instance = context.new_page()
                journal_login = LoginPage(journal_page_instance)
                journal_login.login_journal(JOURNAL_URL, director_phone, IMMUTABLE_PASSWORD)
                print(f"  > [SUCCESS] Logged into Journal for year {year}")
                
                # 5. Form Journals (Друк звітності)
                try:
                    reports_page = JournalReportsPage(journal_page_instance)
                    reports_page.create_journals()
                except Exception as e:
                    print(f"  > [ERROR] Failed to form journals for year {year}: {e}")
                
                print("  > Closing journal tab...")
                journal_page_instance.close()
                time.sleep(1)
                
                # 6. Check Electronic Archive
                try:
                    dashboard_url = f"https://manage-recovery.eschool-ua.com/school/{school_id}"
                    archive_page = ElectronicArchivePage(admin_page)
                    archive_page.verify_journals(dashboard_url, year)
                except Exception as e:
                    print(f"  > [ERROR] Failed to check Electronic Archive for year {year}: {e}")

                print("  > Moving to next year...")

        except Exception as e:
            print(f"\n[ERROR] An error occurred during automation: {e}")
        
        finally:
            print("\nAutomation complete. Closing browser.")
            browser.close()

if __name__ == "__main__":
    import builtins
    parser = argparse.ArgumentParser(description="Past Year Data Restoration Script")
    parser.add_argument("--school-id", type=str, help="School ID (e.g. 4362)")
    parser.add_argument("--admin-login", type=str, help="Admin portal login")
    parser.add_argument("--fallback-phone", type=str, help="Fallback phone number if extraction fails")
    args = parser.parse_args()

    school_id = args.school_id
    if not school_id:
        school_id = builtins.input("Enter School ID (e.g. 4362): ").strip()
        if not school_id:
            print("Error: School ID is required!")
            exit(1)

    admin_login = args.admin_login
    if not admin_login:
        default_admin = f"admin{school_id}"
        admin_login = builtins.input(f"Enter Admin Login [{default_admin}]: ").strip()
        if not admin_login:
            admin_login = default_admin

    fallback_phone = args.fallback_phone
    if not fallback_phone:
        fallback_phone = builtins.input("Enter Fallback Phone [380987564215]: ").strip()
        if not fallback_phone:
            fallback_phone = "380987564215"

    run(school_id, admin_login, fallback_phone)
