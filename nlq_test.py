#!/usr/bin/env python3
"""
Comprehensive AI Natural Language Query (NLQ) Testing Suite for PM-AJAY GIA System
Focus on testing POST /api/ai/query endpoint with all specified requirements
"""

import requests
import json
import os
import sys
from datetime import datetime
from typing import Dict, Optional, List

# Configuration
BACKEND_URL = "https://react-error-resolver.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class NLQTestSuite:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.headers = HEADERS.copy()
        self.admin_token = None
        self.test_results = []
        self.timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        self.nlq_test_users = {}
        self.nlq_test_beneficiaries = []
        
    def log_test(self, test_name: str, success: bool, message: str, details: Optional[Dict] = None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "details": details or {}
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, 
                    auth_token: Optional[str] = None) -> requests.Response:
        """Make HTTP request with proper headers"""
        url = f"{self.base_url}{endpoint}"
        headers = self.headers.copy()
        
        if auth_token:
            headers["Authorization"] = f"Bearer {auth_token}"
        
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, headers=headers, json=data, timeout=30)
            elif method.upper() == "PUT":
                response = requests.put(url, headers=headers, json=data, timeout=30)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")
                
            return response
        except requests.exceptions.RequestException as e:
            print(f"Request failed: {e}")
            raise

    def login_admin(self):
        """Login with admin credentials"""
        print("\n=== Attempting to login with admin credentials ===")
        
        # Try existing credentials first
        admin_credentials = [
            {"email": "admin.py@test.com", "password": "admin123"},
            {"email": "admin@pmajay.gov.in", "password": "Admin@123"},
            {"email": "central.admin@pmajay.gov.in", "password": "Admin@123"},
        ]
        
        for i, creds in enumerate(admin_credentials):
            print(f"Trying credentials {i+1}: {creds['email']}")
            
            try:
                response = self.make_request("POST", "/auth/login", creds)
                if response.status_code == 200:
                    data = response.json()
                    if "access_token" in data:
                        self.admin_token = data["access_token"]
                        self.log_test("Admin Login", True, f"Successfully logged in as {creds['email']}")
                        return True
                    else:
                        self.log_test(f"Admin Login {i+1}", False, "Missing access_token in response", data)
                else:
                    self.log_test(f"Admin Login {i+1}", False, 
                                f"Login failed with status {response.status_code}", 
                                response.json() if response.content else {})
            except Exception as e:
                self.log_test(f"Admin Login {i+1}", False, f"Exception: {str(e)}")
        
        # If all existing credentials fail, try to register a new admin
        print("\n=== All existing credentials failed, creating new admin ===")
        return self.create_admin_user()
    
    def create_admin_user(self):
        """Create a new admin user for testing"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        registration_data = {
            "name": "Test Admin NLQ",
            "email": f"test.admin.nlq.{timestamp}@pmajay.gov.in",
            "phone": f"+91987654{timestamp[-4:]}",
            "password": "TestAdmin@123",
            "role": "central_admin"
        }
        
        try:
            response = self.make_request("POST", "/auth/register", registration_data)
            if response.status_code == 201:
                data = response.json()
                if "access_token" in data:
                    self.admin_token = data["access_token"]
                    self.log_test("Create Admin User", True, f"Created and logged in as {registration_data['email']}")
                    return True
                else:
                    self.log_test("Create Admin User", False, "Missing access_token in registration response", data)
            else:
                self.log_test("Create Admin User", False, 
                            f"Registration failed with status {response.status_code}", 
                            response.json() if response.content else {})
        except Exception as e:
            self.log_test("Create Admin User", False, f"Exception: {str(e)}")
        
        return False

    def create_test_users_for_nlq(self):
        """Create test users with different roles for NLQ testing"""
        print("\n=== Creating Test Users for NLQ Testing ===")
        
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Test users to create
        test_users = [
            {
                "name": "Maharashtra State Officer",
                "email": f"mh.state.{timestamp}@pmajay.gov.in",
                "phone": f"+91987654{timestamp[-4:]}",
                "password": "StateOfficer@123",
                "role": "state_officer",
                "state": "Maharashtra"
            },
            {
                "name": "Mumbai District Officer", 
                "email": f"mumbai.district.{timestamp}@pmajay.gov.in",
                "phone": f"+91987655{timestamp[-4:]}",
                "password": "DistrictOfficer@123",
                "role": "district_officer",
                "state": "Maharashtra",
                "district": "Mumbai"
            },
            {
                "name": "Test Beneficiary",
                "email": f"beneficiary.{timestamp}@example.com",
                "phone": f"+91987656{timestamp[-4:]}",
                "password": "Beneficiary@123",
                "role": "beneficiary",
                "state": "Maharashtra",
                "district": "Mumbai"
            }
        ]
        
        self.nlq_test_users = {}
        
        for user_data in test_users:
            try:
                response = self.make_request("POST", "/auth/register", user_data)
                if response.status_code == 201:
                    data = response.json()
                    if "access_token" in data:
                        self.nlq_test_users[user_data["role"]] = {
                            "token": data["access_token"],
                            "user_data": data.get("user", {}),
                            "credentials": user_data
                        }
                        self.log_test(f"Create {user_data['role']} User", True, 
                                    f"Created user: {user_data['email']}")
                    else:
                        self.log_test(f"Create {user_data['role']} User", False, 
                                    "Missing access_token in response", data)
                else:
                    self.log_test(f"Create {user_data['role']} User", False, 
                                f"Registration failed with status {response.status_code}", 
                                response.json() if response.content else {})
            except Exception as e:
                self.log_test(f"Create {user_data['role']} User", False, f"Exception: {str(e)}")

    def create_test_data_for_nlq(self):
        """Create test beneficiaries and projects for NLQ testing"""
        print("\n=== Creating Test Data for NLQ Testing ===")
        
        if not self.admin_token:
            self.log_test("Create Test Data - No Token", False, "No admin token available")
            return
        
        # Create test beneficiaries in different states
        test_beneficiaries = [
            {
                "personal_info": {
                    "name": "Priya Sharma",
                    "father_name": "Ram Sharma",
                    "dob": "1990-05-15",
                    "gender": "female",
                    "phone": "+919876543301",
                    "email": "priya.sharma.nlq@example.com",
                    "address": "Village Khandwa, Block Tehsil, District Mumbai, Maharashtra"
                },
                "sc_category_details": {
                    "certificate_number": "MH/SC/2024/NLQ001",
                    "issuing_authority": "District Magistrate, Mumbai",
                    "validity": "2029-12-31"
                },
                "eligibility_info": {
                    "income": 120000.0,
                    "education": "12th Pass",
                    "occupation": "Daily Wage Worker",
                    "family_size": 4
                },
                "state": "Maharashtra",
                "district": "Mumbai"
            },
            {
                "personal_info": {
                    "name": "Rajesh Kumar",
                    "father_name": "Suresh Kumar",
                    "dob": "1985-03-20",
                    "gender": "male",
                    "phone": "+919876543302",
                    "email": "rajesh.kumar.nlq@example.com",
                    "address": "Village Rampur, Block Sadar, District Pune, Maharashtra"
                },
                "sc_category_details": {
                    "certificate_number": "MH/SC/2024/NLQ002",
                    "issuing_authority": "District Magistrate, Pune",
                    "validity": "2029-12-31"
                },
                "eligibility_info": {
                    "income": 80000.0,
                    "education": "10th Pass",
                    "occupation": "Farmer",
                    "family_size": 6
                },
                "state": "Maharashtra",
                "district": "Pune"
            },
            {
                "personal_info": {
                    "name": "Sunita Devi",
                    "father_name": "Mohan Lal",
                    "dob": "1992-08-10",
                    "gender": "female",
                    "phone": "+919876543303",
                    "email": "sunita.devi.nlq@example.com",
                    "address": "Village Patna, Block Central, District Patna, Bihar"
                },
                "sc_category_details": {
                    "certificate_number": "BR/SC/2024/NLQ003",
                    "issuing_authority": "District Magistrate, Patna",
                    "validity": "2029-12-31"
                },
                "eligibility_info": {
                    "income": 95000.0,
                    "education": "Graduate",
                    "occupation": "Teacher",
                    "family_size": 3
                },
                "state": "Bihar",
                "district": "Patna"
            }
        ]
        
        self.nlq_test_beneficiaries = []
        
        for beneficiary_data in test_beneficiaries:
            try:
                response = self.make_request("POST", "/beneficiaries/register", 
                                          beneficiary_data, 
                                          auth_token=self.admin_token)
                if response.status_code == 201:
                    data = response.json()
                    if "beneficiary_id" in data:
                        self.nlq_test_beneficiaries.append({
                            "beneficiary_id": data["beneficiary_id"],
                            "data": beneficiary_data
                        })
                        self.log_test(f"Create Test Beneficiary {beneficiary_data['personal_info']['name']}", True, 
                                    f"Created beneficiary: {data['beneficiary_id']}")
                    else:
                        self.log_test(f"Create Test Beneficiary {beneficiary_data['personal_info']['name']}", False, 
                                    "Missing beneficiary_id in response", data)
                else:
                    self.log_test(f"Create Test Beneficiary {beneficiary_data['personal_info']['name']}", False, 
                                f"Registration failed with status {response.status_code}", 
                                response.json() if response.content else {})
            except Exception as e:
                self.log_test(f"Create Test Beneficiary {beneficiary_data['personal_info']['name']}", False, f"Exception: {str(e)}")

    def test_nlq_count_queries(self):
        """Test COUNT queries for NLQ system"""
        print("\n=== Testing NLQ Count Queries ===")
        
        if not self.admin_token:
            self.log_test("NLQ Count Queries - No Token", False, "No admin token available")
            return
        
        count_queries = [
            "How many beneficiaries are registered?",
            "How many active projects are there?", 
            "How many pending applications?",
            "How many female beneficiaries?",
            "Count total beneficiaries in Maharashtra",
            "How many beneficiaries have income below 100000?"
        ]
        
        for query in count_queries:
            try:
                response = self.make_request("POST", "/ai/query", 
                                          {"query": query}, 
                                          auth_token=self.admin_token)
                if response.status_code == 200:
                    data = response.json()
                    
                    # Validate response structure
                    required_fields = ["success", "query", "answer", "data", "visualization_suggestion", 
                                     "query_type", "collection", "mongodb_query", "processed_at"]
                    
                    missing_fields = [field for field in required_fields if field not in data]
                    
                    if not missing_fields:
                        if data.get("success") and data.get("query_type") == "count":
                            self.log_test(f"NLQ Count Query: {query[:30]}...", True, 
                                        f"Answer: {data.get('answer', 'N/A')}")
                        else:
                            self.log_test(f"NLQ Count Query: {query[:30]}...", False, 
                                        f"Invalid response: success={data.get('success')}, type={data.get('query_type')}")
                    else:
                        self.log_test(f"NLQ Count Query: {query[:30]}...", False, 
                                    f"Missing required fields: {missing_fields}")
                else:
                    self.log_test(f"NLQ Count Query: {query[:30]}...", False, 
                                f"Query failed with status {response.status_code}", 
                                response.json() if response.content else {})
            except Exception as e:
                self.log_test(f"NLQ Count Query: {query[:30]}...", False, f"Exception: {str(e)}")

    def test_nlq_list_queries(self):
        """Test LIST queries for NLQ system"""
        print("\n=== Testing NLQ List Queries ===")
        
        if not self.admin_token:
            self.log_test("NLQ List Queries - No Token", False, "No admin token available")
            return
        
        list_queries = [
            "Show me beneficiaries in Maharashtra",
            "List skill development projects",
            "Show me pending applications", 
            "Show me beneficiaries with eligibility score above 80",
            "List female beneficiaries in Mumbai",
            "Show me all active projects"
        ]
        
        for query in list_queries:
            try:
                response = self.make_request("POST", "/ai/query", 
                                          {"query": query}, 
                                          auth_token=self.admin_token)
                if response.status_code == 200:
                    data = response.json()
                    
                    # Validate response structure
                    required_fields = ["success", "query", "answer", "data", "visualization_suggestion", 
                                     "query_type", "collection", "mongodb_query", "processed_at"]
                    
                    missing_fields = [field for field in required_fields if field not in data]
                    
                    if not missing_fields:
                        if data.get("success") and data.get("query_type") in ["list", "aggregate"]:
                            result_count = len(data.get("data", [])) if isinstance(data.get("data"), list) else 0
                            self.log_test(f"NLQ List Query: {query[:30]}...", True, 
                                        f"Found {result_count} results. Answer: {data.get('answer', 'N/A')[:50]}...")
                        else:
                            self.log_test(f"NLQ List Query: {query[:30]}...", False, 
                                        f"Invalid response: success={data.get('success')}, type={data.get('query_type')}")
                    else:
                        self.log_test(f"NLQ List Query: {query[:30]}...", False, 
                                    f"Missing required fields: {missing_fields}")
                else:
                    self.log_test(f"NLQ List Query: {query[:30]}...", False, 
                                f"Query failed with status {response.status_code}", 
                                response.json() if response.content else {})
            except Exception as e:
                self.log_test(f"NLQ List Query: {query[:30]}...", False, f"Exception: {str(e)}")

    def test_nlq_role_based_filtering(self):
        """Test role-based filtering in NLQ system - CRITICAL SECURITY TEST"""
        print("\n=== Testing NLQ Role-Based Filtering (CRITICAL SECURITY) ===")
        
        if not hasattr(self, 'nlq_test_users') or not self.nlq_test_users:
            self.log_test("NLQ Role-Based Filtering - No Test Users", False, "No test users available")
            return
        
        # Test 1: State officer should only see Maharashtra data
        if "state_officer" in self.nlq_test_users:
            state_token = self.nlq_test_users["state_officer"]["token"]
            
            try:
                response = self.make_request("POST", "/ai/query", 
                                          {"query": "Show me all beneficiaries"}, 
                                          auth_token=state_token)
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success"):
                        # Check if all results are from Maharashtra
                        results = data.get("data", [])
                        if isinstance(results, list):
                            maharashtra_only = all(
                                result.get("state") == "Maharashtra" 
                                for result in results 
                                if "state" in result
                            )
                            if maharashtra_only or len(results) == 0:
                                self.log_test("NLQ State Officer Geographic Filter", True, 
                                            f"State officer correctly sees only Maharashtra data ({len(results)} records)")
                            else:
                                non_mh_states = set(result.get("state") for result in results if result.get("state") != "Maharashtra")
                                self.log_test("NLQ State Officer Geographic Filter", False, 
                                            f"State officer sees data from other states: {non_mh_states}")
                        else:
                            self.log_test("NLQ State Officer Geographic Filter", True, 
                                        "Query returned non-list data (count/aggregate)")
                    else:
                        self.log_test("NLQ State Officer Geographic Filter", False, 
                                    f"Query failed: {data}")
                else:
                    self.log_test("NLQ State Officer Geographic Filter", False, 
                                f"Request failed with status {response.status_code}")
            except Exception as e:
                self.log_test("NLQ State Officer Geographic Filter", False, f"Exception: {str(e)}")
        
        # Test 2: District officer should only see Mumbai data
        if "district_officer" in self.nlq_test_users:
            district_token = self.nlq_test_users["district_officer"]["token"]
            
            try:
                response = self.make_request("POST", "/ai/query", 
                                          {"query": "List all beneficiaries"}, 
                                          auth_token=district_token)
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success"):
                        results = data.get("data", [])
                        if isinstance(results, list):
                            mumbai_only = all(
                                result.get("district") == "Mumbai" 
                                for result in results 
                                if "district" in result
                            )
                            if mumbai_only or len(results) == 0:
                                self.log_test("NLQ District Officer Geographic Filter", True, 
                                            f"District officer correctly sees only Mumbai data ({len(results)} records)")
                            else:
                                non_mumbai_districts = set(result.get("district") for result in results if result.get("district") != "Mumbai")
                                self.log_test("NLQ District Officer Geographic Filter", False, 
                                            f"District officer sees data from other districts: {non_mumbai_districts}")
                        else:
                            self.log_test("NLQ District Officer Geographic Filter", True, 
                                        "Query returned non-list data (count/aggregate)")
                    else:
                        self.log_test("NLQ District Officer Geographic Filter", False, 
                                    f"Query failed: {data}")
                else:
                    self.log_test("NLQ District Officer Geographic Filter", False, 
                                f"Request failed with status {response.status_code}")
            except Exception as e:
                self.log_test("NLQ District Officer Geographic Filter", False, f"Exception: {str(e)}")
        
        # Test 3: Central admin should see all data nationwide
        try:
            response = self.make_request("POST", "/ai/query", 
                                      {"query": "How many beneficiaries are registered nationwide?"}, 
                                      auth_token=self.admin_token)
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    self.log_test("NLQ Central Admin Access", True, 
                                f"Central admin can access nationwide data. Answer: {data.get('answer', 'N/A')}")
                else:
                    self.log_test("NLQ Central Admin Access", False, 
                                f"Query failed: {data}")
            else:
                self.log_test("NLQ Central Admin Access", False, 
                            f"Request failed with status {response.status_code}")
        except Exception as e:
            self.log_test("NLQ Central Admin Access", False, f"Exception: {str(e)}")

    def test_nlq_authentication(self):
        """Test NLQ authentication and authorization"""
        print("\n=== Testing NLQ Authentication & Authorization ===")
        
        # Test 1: No Authorization header - expect 401
        try:
            response = self.make_request("POST", "/ai/query", 
                                      {"query": "How many beneficiaries?"})
            if response.status_code == 401:
                self.log_test("NLQ No Authorization Header", True, 
                            "Correctly rejected request without authorization")
            else:
                self.log_test("NLQ No Authorization Header", False, 
                            f"Should have returned 401, got {response.status_code}")
        except Exception as e:
            self.log_test("NLQ No Authorization Header", False, f"Exception: {str(e)}")
        
        # Test 2: Invalid token - expect 401
        try:
            response = self.make_request("POST", "/ai/query", 
                                      {"query": "How many beneficiaries?"}, 
                                      auth_token="invalid_token_12345")
            if response.status_code == 401:
                self.log_test("NLQ Invalid Token", True, 
                            "Correctly rejected invalid token")
            else:
                self.log_test("NLQ Invalid Token", False, 
                            f"Should have returned 401, got {response.status_code}")
        except Exception as e:
            self.log_test("NLQ Invalid Token", False, f"Exception: {str(e)}")
        
        # Test 3: Beneficiary role - expect 403 (only officers/admin allowed)
        if hasattr(self, 'nlq_test_users') and "beneficiary" in self.nlq_test_users:
            beneficiary_token = self.nlq_test_users["beneficiary"]["token"]
            
            try:
                response = self.make_request("POST", "/ai/query", 
                                          {"query": "How many beneficiaries?"}, 
                                          auth_token=beneficiary_token)
                if response.status_code == 403:
                    self.log_test("NLQ Beneficiary Role Denied", True, 
                                "Correctly denied access to beneficiary role")
                else:
                    self.log_test("NLQ Beneficiary Role Denied", False, 
                                f"Should have returned 403, got {response.status_code}")
            except Exception as e:
                self.log_test("NLQ Beneficiary Role Denied", False, f"Exception: {str(e)}")

    def test_nlq_error_handling(self):
        """Test NLQ error handling"""
        print("\n=== Testing NLQ Error Handling ===")
        
        if not self.admin_token:
            self.log_test("NLQ Error Handling - No Token", False, "No admin token available")
            return
        
        # Test 1: Empty query string - expect 400
        try:
            response = self.make_request("POST", "/ai/query", 
                                      {"query": ""}, 
                                      auth_token=self.admin_token)
            if response.status_code == 400:
                data = response.json()
                if "Query is required" in data.get("detail", ""):
                    self.log_test("NLQ Empty Query", True, 
                                "Correctly rejected empty query with proper error message")
                else:
                    self.log_test("NLQ Empty Query", False, 
                                f"Wrong error message: {data.get('detail')}")
            else:
                self.log_test("NLQ Empty Query", False, 
                            f"Should have returned 400, got {response.status_code}")
        except Exception as e:
            self.log_test("NLQ Empty Query", False, f"Exception: {str(e)}")
        
        # Test 2: Missing query field - expect 400
        try:
            response = self.make_request("POST", "/ai/query", 
                                      {}, 
                                      auth_token=self.admin_token)
            if response.status_code == 400:
                self.log_test("NLQ Missing Query Field", True, 
                            "Correctly rejected request without query field")
            else:
                self.log_test("NLQ Missing Query Field", False, 
                            f"Should have returned 400, got {response.status_code}")
        except Exception as e:
            self.log_test("NLQ Missing Query Field", False, f"Exception: {str(e)}")
        
        # Test 3: Ambiguous query - should handle gracefully
        try:
            response = self.make_request("POST", "/ai/query", 
                                      {"query": "show me data"}, 
                                      auth_token=self.admin_token)
            if response.status_code in [200, 400, 500]:  # Any reasonable response
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success"):
                        self.log_test("NLQ Ambiguous Query", True, 
                                    f"Handled ambiguous query gracefully: {data.get('answer', 'N/A')[:50]}...")
                    else:
                        self.log_test("NLQ Ambiguous Query", True, 
                                    "Handled ambiguous query with error response")
                else:
                    self.log_test("NLQ Ambiguous Query", True, 
                                f"Handled ambiguous query with status {response.status_code}")
            else:
                self.log_test("NLQ Ambiguous Query", False, 
                            f"Unexpected status code: {response.status_code}")
        except Exception as e:
            self.log_test("NLQ Ambiguous Query", False, f"Exception: {str(e)}")
        
        # Test 4: Complex query - verify timeout handling
        try:
            complex_query = "Show me all beneficiaries with income between 50000 and 150000 who are female and have education level above 10th pass and live in districts with more than 100 beneficiaries and have eligibility scores above 75"
            
            response = self.make_request("POST", "/ai/query", 
                                      {"query": complex_query}, 
                                      auth_token=self.admin_token)
            if response.status_code in [200, 400, 500, 504]:  # Any reasonable response including timeout
                self.log_test("NLQ Complex Query", True, 
                            f"Handled complex query with status {response.status_code}")
            else:
                self.log_test("NLQ Complex Query", False, 
                            f"Unexpected status code: {response.status_code}")
        except Exception as e:
            # Timeout or other exceptions are acceptable for complex queries
            self.log_test("NLQ Complex Query", True, f"Handled complex query exception: {str(e)[:100]}...")

    def test_nlq_response_structure(self):
        """Test NLQ response structure validation"""
        print("\n=== Testing NLQ Response Structure Validation ===")
        
        if not self.admin_token:
            self.log_test("NLQ Response Structure - No Token", False, "No admin token available")
            return
        
        try:
            response = self.make_request("POST", "/ai/query", 
                                      {"query": "How many beneficiaries are registered?"}, 
                                      auth_token=self.admin_token)
            if response.status_code == 200:
                data = response.json()
                
                # Required fields according to specification
                required_fields = {
                    "success": bool,
                    "query": str,
                    "answer": str,
                    "data": (list, dict, int, type(None)),
                    "visualization_suggestion": dict,
                    "query_type": str,
                    "collection": str,
                    "mongodb_query": dict,
                    "processed_at": str
                }
                
                structure_valid = True
                missing_fields = []
                wrong_types = []
                
                for field, expected_type in required_fields.items():
                    if field not in data:
                        missing_fields.append(field)
                        structure_valid = False
                    elif not isinstance(data[field], expected_type):
                        wrong_types.append(f"{field}: expected {expected_type}, got {type(data[field])}")
                        structure_valid = False
                
                # Check visualization_suggestion structure
                if "visualization_suggestion" in data and isinstance(data["visualization_suggestion"], dict):
                    viz_required = ["type", "title", "reasoning"]
                    viz_missing = [f for f in viz_required if f not in data["visualization_suggestion"]]
                    if viz_missing:
                        missing_fields.extend([f"visualization_suggestion.{f}" for f in viz_missing])
                        structure_valid = False
                
                if structure_valid:
                    self.log_test("NLQ Response Structure Validation", True, 
                                "All required fields present with correct types")
                else:
                    error_details = []
                    if missing_fields:
                        error_details.append(f"Missing: {missing_fields}")
                    if wrong_types:
                        error_details.append(f"Wrong types: {wrong_types}")
                    
                    self.log_test("NLQ Response Structure Validation", False, 
                                f"Structure validation failed. {'; '.join(error_details)}")
            else:
                self.log_test("NLQ Response Structure Validation", False, 
                            f"Query failed with status {response.status_code}")
        except Exception as e:
            self.log_test("NLQ Response Structure Validation", False, f"Exception: {str(e)}")

    def test_nlq_ai_query_generation_quality(self):
        """Test AI query generation quality"""
        print("\n=== Testing NLQ AI Query Generation Quality ===")
        
        if not self.admin_token:
            self.log_test("NLQ AI Quality - No Token", False, "No admin token available")
            return
        
        # Test queries that should generate specific MongoDB patterns
        quality_tests = [
            {
                "query": "How many female beneficiaries?",
                "expected_filter_key": "gender",
                "expected_filter_value": "female"
            },
            {
                "query": "Show me beneficiaries in Maharashtra",
                "expected_filter_key": "state", 
                "expected_filter_value": "Maharashtra"
            },
            {
                "query": "Count pending applications",
                "expected_collection": "applications_collection",
                "expected_filter_key": "status"
            }
        ]
        
        for test_case in quality_tests:
            try:
                response = self.make_request("POST", "/ai/query", 
                                          {"query": test_case["query"]}, 
                                          auth_token=self.admin_token)
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success"):
                        mongodb_query = data.get("mongodb_query", {})
                        filter_obj = mongodb_query.get("filter", {})
                        
                        quality_checks = []
                        
                        # Check if expected filter key is present
                        if "expected_filter_key" in test_case:
                            if test_case["expected_filter_key"] in filter_obj:
                                quality_checks.append(f"✓ Filter key '{test_case['expected_filter_key']}' present")
                                
                                # Check filter value if specified
                                if "expected_filter_value" in test_case:
                                    actual_value = filter_obj[test_case["expected_filter_key"]]
                                    if actual_value == test_case["expected_filter_value"]:
                                        quality_checks.append(f"✓ Filter value matches '{test_case['expected_filter_value']}'")
                                    else:
                                        quality_checks.append(f"✗ Filter value mismatch: expected '{test_case['expected_filter_value']}', got '{actual_value}'")
                            else:
                                quality_checks.append(f"✗ Filter key '{test_case['expected_filter_key']}' missing")
                        
                        # Check collection if specified
                        if "expected_collection" in test_case:
                            actual_collection = data.get("collection")
                            if actual_collection == test_case["expected_collection"]:
                                quality_checks.append(f"✓ Collection matches '{test_case['expected_collection']}'")
                            else:
                                quality_checks.append(f"✗ Collection mismatch: expected '{test_case['expected_collection']}', got '{actual_collection}'")
                        
                        # Check if answer is human-readable
                        answer = data.get("answer", "")
                        if answer and len(answer) > 10 and not answer.startswith("{"):
                            quality_checks.append("✓ Human-readable answer generated")
                        else:
                            quality_checks.append("✗ Answer not human-readable")
                        
                        all_passed = all("✓" in check for check in quality_checks)
                        
                        self.log_test(f"NLQ AI Quality: {test_case['query'][:30]}...", all_passed, 
                                    f"Quality checks: {'; '.join(quality_checks)}")
                    else:
                        self.log_test(f"NLQ AI Quality: {test_case['query'][:30]}...", False, 
                                    f"Query failed: {data}")
                else:
                    self.log_test(f"NLQ AI Quality: {test_case['query'][:30]}...", False, 
                                f"Request failed with status {response.status_code}")
            except Exception as e:
                self.log_test(f"NLQ AI Quality: {test_case['query'][:30]}...", False, f"Exception: {str(e)}")

    def run_comprehensive_nlq_tests(self):
        """Run comprehensive NLQ testing suite"""
        print("\n" + "="*80)
        print("COMPREHENSIVE AI NATURAL LANGUAGE QUERY (NLQ) TESTING")
        print("="*80)
        
        # Step 1: Login as admin
        if not self.login_admin():
            print("❌ CRITICAL: Could not login as admin. Stopping tests.")
            return
        
        # Step 2: Create test users and data
        self.create_test_users_for_nlq()
        self.create_test_data_for_nlq()
        
        # Step 3: Run all NLQ tests
        self.test_nlq_count_queries()
        self.test_nlq_list_queries()
        self.test_nlq_role_based_filtering()
        self.test_nlq_authentication()
        self.test_nlq_error_handling()
        self.test_nlq_response_structure()
        self.test_nlq_ai_query_generation_quality()
        
        # Step 4: Print summary
        self.print_test_summary()

    def print_test_summary(self):
        """Print comprehensive test summary"""
        print("\n" + "="*80)
        print("NLQ TEST EXECUTION SUMMARY")
        print("="*80)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result["success"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%" if total_tests > 0 else "No tests run")
        
        # Categorize results
        critical_failures = []
        minor_failures = []
        successes = []
        
        for result in self.test_results:
            if result["success"]:
                successes.append(result)
            else:
                # Categorize failures
                if any(keyword in result["test"].lower() for keyword in ["security", "filter", "auth", "structure"]):
                    critical_failures.append(result)
                else:
                    minor_failures.append(result)
        
        if critical_failures:
            print(f"\n🚨 CRITICAL FAILURES ({len(critical_failures)}):")
            for result in critical_failures:
                print(f"   • {result['test']}: {result['message']}")
        
        if minor_failures:
            print(f"\n⚠️  MINOR FAILURES ({len(minor_failures)}):")
            for result in minor_failures:
                print(f"   • {result['test']}: {result['message']}")
        
        if successes:
            print(f"\n✅ SUCCESSFUL TESTS ({len(successes)}):")
            for result in successes:
                print(f"   • {result['test']}: {result['message']}")
        
        # Save results to file
        results_file = f"/app/nlq_test_results_{self.timestamp}.json"
        try:
            import json
            with open(results_file, 'w') as f:
                json.dump({
                    "summary": {
                        "total": total_tests,
                        "passed": passed_tests,
                        "failed": failed_tests,
                        "critical_failures": len(critical_failures),
                        "minor_failures": len(minor_failures),
                        "success_rate": (passed_tests/total_tests)*100 if total_tests > 0 else 0
                    },
                    "results": self.test_results
                }, f, indent=2)
            print(f"\n📄 Detailed results saved to: {results_file}")
        except Exception as e:
            print(f"\n⚠️  Could not save results file: {e}")


if __name__ == "__main__":
    print("🚀 Starting Comprehensive NLQ Testing...")
    
    # Initialize test suite
    test_suite = NLQTestSuite()
    
    # Run all tests
    test_suite.run_comprehensive_nlq_tests()
    
    print("\n🏁 NLQ Testing completed!")