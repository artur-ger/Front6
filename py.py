import requests
import uuid
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

url = "https://gigachat.devices.sberbank.ru/api/v2/oauth"

payload = {
  'scope': 'GIGACHAT_API_PERS'
}

authorization_key = "MDE5ZDRlYTgtNzQxZi03NzVkLWFlZTAtZDg4ZjY2YTVhZDAyOjdhMTE3OGM2LTJmNWUtNDJmMy1hMjM4LTNiY2QwYmYzOWNhYw=="

headers = {
  'Content-Type': 'application/x-www-form-urlencoded',
  'Accept': 'application/json',
  'RqUID': str(uuid.uuid4()),
  'Authorization': f'Basic {authorization_key}'
}

response = requests.post(url, headers=headers, data=payload, verify=False, timeout=30)

print("status:", response.status_code)

try:
  data = response.json()
except ValueError:
  data = None

if response.ok and isinstance(data, dict) and data.get('access_token'):
  token = data['access_token']
  print("access_token:")
  print(token)
  print("\n.env line:")
  print(f"VITE_GIGACHAT_ACCESS_TOKEN={token}")
else:
  print(response.text)