import os, re

if os.path.exists('js/settings.js'):
    with open('js/settings.js', 'r', encoding='utf-8') as f:
        content = f.read()

    # Change 'users' key to 'all_users' to match index.html auth logic
    content = content.replace("'users'", "'all_users'")
    
    # Remove btoa for password since index.html uses plaintext for the demo
    content = content.replace("btoa(current)", "current")
    content = content.replace("btoa(newPass)", "newPass")
    
    with open('js/settings.js', 'w', encoding='utf-8') as f:
        f.write(content)

# Add cache buster
import time
v = int(time.time())
if os.path.exists('settings.html'):
    with open('settings.html', 'r', encoding='utf-8') as f:
        html = f.read()
    html = re.sub(r'src="js/settings\.js(\?v=[^"]*)?"', f'src="js/settings.js?v={v}"', html)
    with open('settings.html', 'w', encoding='utf-8') as f:
        f.write(html)
