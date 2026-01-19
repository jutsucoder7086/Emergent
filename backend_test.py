import requests
import sys
import json
from datetime import datetime, timedelta

class FinanceTrackerAPITester:
    def __init__(self, base_url="https://income-tracker-159.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "status": "PASSED" if success else "FAILED",
            "details": details
        })

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200 and "Finance Tracker API" in response.text
            self.log_test("API Root Endpoint", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("API Root Endpoint", False, str(e))
            return False

    def test_create_transaction(self, transaction_data):
        """Test creating a transaction"""
        try:
            response = requests.post(f"{self.api_url}/transactions", json=transaction_data, timeout=10)
            success = response.status_code == 200
            if success:
                data = response.json()
                success = all(key in data for key in ['id', 'type', 'amount', 'category', 'date'])
            self.log_test(f"Create Transaction ({transaction_data['type']})", success, 
                         f"Status: {response.status_code}")
            return response.json() if success else None
        except Exception as e:
            self.log_test(f"Create Transaction ({transaction_data['type']})", False, str(e))
            return None

    def test_get_transactions(self, month=None, year=None):
        """Test getting transactions"""
        try:
            params = {}
            if month:
                params['month'] = month
            if year:
                params['year'] = year
            
            response = requests.get(f"{self.api_url}/transactions", params=params, timeout=10)
            success = response.status_code == 200
            if success:
                data = response.json()
                success = isinstance(data, list)
            
            filter_desc = f" (month={month}, year={year})" if month or year else ""
            self.log_test(f"Get Transactions{filter_desc}", success, f"Status: {response.status_code}")
            return response.json() if success else []
        except Exception as e:
            self.log_test("Get Transactions", False, str(e))
            return []

    def test_delete_transaction(self, transaction_id):
        """Test deleting a transaction"""
        try:
            response = requests.delete(f"{self.api_url}/transactions/{transaction_id}", timeout=10)
            success = response.status_code == 200
            self.log_test("Delete Transaction", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("Delete Transaction", False, str(e))
            return False

    def test_get_summary(self, month=None, year=None):
        """Test getting summary"""
        try:
            params = {}
            if month:
                params['month'] = month
            if year:
                params['year'] = year
            
            response = requests.get(f"{self.api_url}/summary", params=params, timeout=10)
            success = response.status_code == 200
            if success:
                data = response.json()
                required_fields = ['total_income', 'total_expense', 'net_balance', 'transaction_count']
                success = all(field in data for field in required_fields)
            
            self.log_test("Get Summary", success, f"Status: {response.status_code}")
            return response.json() if success else None
        except Exception as e:
            self.log_test("Get Summary", False, str(e))
            return None

    def test_get_category_breakdown(self, month=None, year=None):
        """Test getting category breakdown"""
        try:
            params = {}
            if month:
                params['month'] = month
            if year:
                params['year'] = year
            
            response = requests.get(f"{self.api_url}/category-breakdown", params=params, timeout=10)
            success = response.status_code == 200
            if success:
                data = response.json()
                success = isinstance(data, list)
            
            self.log_test("Get Category Breakdown", success, f"Status: {response.status_code}")
            return response.json() if success else []
        except Exception as e:
            self.log_test("Get Category Breakdown", False, str(e))
            return []

    def test_export_csv(self, month=None, year=None):
        """Test CSV export"""
        try:
            params = {}
            if month:
                params['month'] = month
            if year:
                params['year'] = year
            
            response = requests.get(f"{self.api_url}/export-csv", params=params, timeout=10)
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            
            self.log_test("Export CSV", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("Export CSV", False, str(e))
            return False

    def run_comprehensive_test(self):
        """Run all tests"""
        print("🚀 Starting Finance Tracker API Tests...")
        print(f"Testing against: {self.api_url}")
        print("=" * 50)

        # Test 1: API Root
        if not self.test_api_root():
            print("❌ API is not accessible. Stopping tests.")
            return False

        # Test 2: Create sample transactions
        today = datetime.now().strftime('%Y-%m-%d')
        
        # Income transaction
        income_data = {
            "type": "income",
            "amount": 50000.0,
            "category": "Salary",
            "description": "Monthly salary",
            "date": today
        }
        income_transaction = self.test_create_transaction(income_data)

        # Expense transaction
        expense_data = {
            "type": "expense",
            "amount": 1500.50,
            "category": "Food",
            "description": "Grocery shopping",
            "date": today
        }
        expense_transaction = self.test_create_transaction(expense_data)

        # Test 3: Get transactions
        transactions = self.test_get_transactions()
        
        # Test 4: Get transactions with filters
        current_month = str(datetime.now().month)
        current_year = str(datetime.now().year)
        filtered_transactions = self.test_get_transactions(current_month, current_year)

        # Test 5: Get summary
        summary = self.test_get_summary()
        if summary:
            print(f"📊 Summary: Income=₹{summary['total_income']}, Expense=₹{summary['total_expense']}, Balance=₹{summary['net_balance']}")

        # Test 6: Get category breakdown
        breakdown = self.test_get_category_breakdown()

        # Test 7: Export CSV
        self.test_export_csv()

        # Test 8: Delete transaction (if we created one)
        if income_transaction and 'id' in income_transaction:
            self.test_delete_transaction(income_transaction['id'])

        # Test 9: Verify deletion worked
        transactions_after_delete = self.test_get_transactions()

        print("\n" + "=" * 50)
        print(f"📈 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed. Check the details above.")
            return False

def main():
    tester = FinanceTrackerAPITester()
    success = tester.run_comprehensive_test()
    
    # Save detailed results
    with open('/app/test_reports/backend_api_results.json', 'w') as f:
        json.dump({
            'timestamp': datetime.now().isoformat(),
            'total_tests': tester.tests_run,
            'passed_tests': tester.tests_passed,
            'success_rate': f"{(tester.tests_passed/tester.tests_run)*100:.1f}%" if tester.tests_run > 0 else "0%",
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())