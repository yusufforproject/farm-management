import requests
import sys
import json
from datetime import datetime

class PoultryAPITester:
    def __init__(self, base_url="https://farm-reports.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_result(self, test_name, success, message="", response_data=None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "response_data": response_data
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {test_name}: {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            
            try:
                response_json = response.json()
            except:
                response_json = {"raw_response": response.text}

            message = f"Status: {response.status_code} (expected {expected_status})"
            if not success:
                message += f" - Response: {response.text[:200]}"

            self.log_result(name, success, message, response_json)
            return success, response_json

        except Exception as e:
            self.log_result(name, False, f"Error: {str(e)}")
            return False, {}

    def test_auth_flow(self):
        """Test authentication flow"""
        print("\n🔐 Testing Authentication...")
        
        # Test register
        test_user = f"testuser_{datetime.now().strftime('%H%M%S')}"
        register_data = {"username": test_user, "password": "testpass123"}
        
        success, _ = self.run_test(
            "Register User",
            "POST",
            "auth/register",
            200,
            data=register_data
        )
        
        if not success:
            return False
        
        # Test login
        success, response = self.run_test(
            "Login User",
            "POST",
            "auth/login",
            200,
            data=register_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_kontrak_management(self):
        """Test kontrak item management"""
        print("\n📋 Testing Kontrak Management...")
        
        # Create biaya item
        biaya_data = {
            "category": "biaya",
            "item_name": "DOC Test",
            "harga_kontrak": 5000.0,
            "unit": "Ekor"
        }
        
        success, biaya_response = self.run_test(
            "Create Biaya Item",
            "POST",
            "kontrak",
            200,
            data=biaya_data
        )
        
        biaya_id = biaya_response.get('id') if success else None
        
        # Create pendapatan item
        pendapatan_data = {
            "category": "pendapatan",
            "item_name": "1.1 - 1.19",
            "harga_kontrak": 20000.0,
            "unit": "Kg"
        }
        
        success, pendapatan_response = self.run_test(
            "Create Pendapatan Item",
            "POST",
            "kontrak",
            200,
            data=pendapatan_data
        )
        
        pendapatan_id = pendapatan_response.get('id') if success else None
        
        # Get all kontrak items
        self.run_test(
            "Get All Kontrak Items",
            "GET",
            "kontrak",
            200
        )
        
        # Get biaya items only
        self.run_test(
            "Get Biaya Items",
            "GET",
            "kontrak/biaya",
            200
        )
        
        # Get pendapatan items only
        self.run_test(
            "Get Pendapatan Items",
            "GET",
            "kontrak/pendapatan",
            200
        )
        
        return biaya_id, pendapatan_id

    def test_periode_management(self):
        """Test periode management"""
        print("\n📅 Testing Periode Management...")
        
        # Create periode
        periode_data = {
            "nama_periode": f"Test Periode {datetime.now().strftime('%H%M%S')}",
            "tanggal_mulai": "2025-01-01",
            "tanggal_selesai": "2025-03-31"
        }
        
        success, periode_response = self.run_test(
            "Create Periode",
            "POST",
            "periode",
            200,
            data=periode_data
        )
        
        periode_id = periode_response.get('id') if success else None
        
        # Get all periode
        self.run_test(
            "Get All Periode",
            "GET",
            "periode",
            200
        )
        
        # Get active periode
        self.run_test(
            "Get Active Periode",
            "GET",
            "periode/aktif",
            200
        )
        
        return periode_id

    def test_data_truk_operations(self, periode_id):
        """Test data truk operations"""
        print("\n🚛 Testing Data Truk Operations...")
        
        if not periode_id:
            self.log_result("Data Truk Test", False, "No periode_id available")
            return None
        
        # Create data truk entries
        data_truk_entries = [
            {"periode_id": periode_id, "tonase": 1200.5, "ekor": 1000},
            {"periode_id": periode_id, "tonase": 1150.0, "ekor": 950},
            {"periode_id": periode_id, "tonase": 1300.2, "ekor": 1100}
        ]
        
        data_truk_ids = []
        for i, data in enumerate(data_truk_entries):
            success, response = self.run_test(
                f"Create Data Truk {i+1}",
                "POST",
                "data-truk",
                200,
                data=data
            )
            if success:
                data_truk_ids.append(response.get('id'))
                # Verify average calculation
                expected_avg = data['tonase'] / data['ekor']
                actual_avg = response.get('average', 0)
                avg_correct = abs(expected_avg - actual_avg) < 0.0001
                self.log_result(
                    f"Average Calculation {i+1}",
                    avg_correct,
                    f"Expected: {expected_avg:.4f}, Got: {actual_avg:.4f}"
                )
        
        # Get data truk by periode
        self.run_test(
            "Get Data Truk by Periode",
            "GET",
            f"data-truk/{periode_id}",
            200
        )
        
        return data_truk_ids

    def test_biaya_operations(self, periode_id, biaya_kontrak_id):
        """Test biaya operations"""
        print("\n💰 Testing Biaya Operations...")
        
        if not periode_id or not biaya_kontrak_id:
            self.log_result("Biaya Test", False, "Missing periode_id or biaya_kontrak_id")
            return []
        
        # Create biaya entries
        biaya_data = {
            "periode_id": periode_id,
            "kontrak_item_id": biaya_kontrak_id,
            "jumlah": 1000.0
        }
        
        success, biaya_response = self.run_test(
            "Create Biaya Entry",
            "POST",
            "biaya",
            200,
            data=biaya_data
        )
        
        biaya_id = biaya_response.get('id') if success else None
        
        # Get biaya by periode
        self.run_test(
            "Get Biaya by Periode",
            "GET",
            f"biaya/{periode_id}",
            200
        )
        
        return [biaya_id] if biaya_id else []

    def test_bonus_operations(self, periode_id):
        """Test bonus operations"""
        print("\n🎁 Testing Bonus Operations...")
        
        if not periode_id:
            self.log_result("Bonus Test", False, "No periode_id available")
            return []
        
        # Create bonus entries
        bonus_data = {
            "periode_id": periode_id,
            "item_name": "Bonus FCR Test",
            "nilai": 500000.0
        }
        
        success, bonus_response = self.run_test(
            "Create Bonus Entry",
            "POST",
            "bonus",
            200,
            data=bonus_data
        )
        
        bonus_id = bonus_response.get('id') if success else None
        
        # Get bonus by periode
        self.run_test(
            "Get Bonus by Periode",
            "GET",
            f"bonus/{periode_id}",
            200
        )
        
        return [bonus_id] if bonus_id else []

    def test_rhup_report(self, periode_id):
        """Test RHUP report generation"""
        print("\n📊 Testing RHUP Report...")
        
        if not periode_id:
            self.log_result("RHUP Report Test", False, "No periode_id available")
            return
        
        # Get RHUP report
        success, rhup_data = self.run_test(
            "Get RHUP Report",
            "GET",
            f"rhup/{periode_id}",
            200
        )
        
        if success:
            # Verify report structure
            required_sections = ['periode', 'biaya', 'pendapatan', 'bonus', 'data_truk']
            for section in required_sections:
                has_section = section in rhup_data
                self.log_result(
                    f"RHUP Section: {section}",
                    has_section,
                    f"Section {'found' if has_section else 'missing'}"
                )
            
            # Verify pendapatan ranges logic
            if 'pendapatan' in rhup_data and 'ranges' in rhup_data['pendapatan']:
                ranges_found = len([r for r in rhup_data['pendapatan']['ranges'] if r.get('tonase', 0) > 0])
                self.log_result(
                    "Pendapatan Range Distribution",
                    ranges_found > 0,
                    f"Found {ranges_found} ranges with tonase > 0"
                )

    def test_pdf_export(self, periode_id):
        """Test PDF export functionality"""
        print("\n📄 Testing PDF Export...")
        
        if not periode_id:
            self.log_result("PDF Export Test", False, "No periode_id available")
            return
        
        try:
            url = f"{self.api_url}/export-pdf/{periode_id}"
            headers = {'Authorization': f'Bearer {self.token}'} if self.token else {}
            
            response = requests.get(url, headers=headers, timeout=30)
            
            success = response.status_code == 200 and response.headers.get('content-type') == 'application/pdf'
            
            self.log_result(
                "PDF Export",
                success,
                f"Status: {response.status_code}, Content-Type: {response.headers.get('content-type', 'unknown')}"
            )
            
        except Exception as e:
            self.log_result("PDF Export", False, f"Error: {str(e)}")

    def run_all_tests(self):
        """Run complete test suite"""
        print("🧪 Starting Poultry Management API Tests...")
        print(f"🌐 Testing against: {self.base_url}")
        
        # Test basic connectivity
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            self.log_result(
                "API Connectivity",
                response.status_code == 200,
                f"Status: {response.status_code}"
            )
        except Exception as e:
            self.log_result("API Connectivity", False, f"Error: {str(e)}")
            return self.get_summary()
        
        # Run test sequence
        if not self.test_auth_flow():
            print("❌ Authentication failed, stopping tests")
            return self.get_summary()
        
        biaya_id, pendapatan_id = self.test_kontrak_management()
        periode_id = self.test_periode_management()
        
        data_truk_ids = self.test_data_truk_operations(periode_id)
        biaya_ids = self.test_biaya_operations(periode_id, biaya_id)
        bonus_ids = self.test_bonus_operations(periode_id)
        
        self.test_rhup_report(periode_id)
        self.test_pdf_export(periode_id)
        
        return self.get_summary()

    def get_summary(self):
        """Get test summary"""
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        summary = {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.tests_run - self.tests_passed,
            "success_rate": f"{success_rate:.1f}%",
            "test_results": self.test_results
        }
        
        print(f"\n📊 Test Summary:")
        print(f"   Total Tests: {self.tests_run}")
        print(f"   Passed: {self.tests_passed}")
        print(f"   Failed: {self.tests_run - self.tests_passed}")
        print(f"   Success Rate: {success_rate:.1f}%")
        
        return summary

def main():
    tester = PoultryAPITester()
    summary = tester.run_all_tests()
    
    # Save results to file
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(summary, f, indent=2)
    
    return 0 if summary['failed_tests'] == 0 else 1

if __name__ == "__main__":
    sys.exit(main())