import os

if os.path.exists('style.css'):
    with open('style.css', 'r', encoding='utf-8') as f:
        content = f.read()

    # The checkbox CSS was duplicated and broken. Let's fix it properly.
    start_str = '/* Global Checkbox rounded corners (bo goc) */'
    end_str = '/* Utility Classes */'
    
    start_idx = content.find(start_str)
    end_idx = content.find(end_str)
    
    if start_idx != -1 and end_idx != -1:
        proper_checkbox_css = """/* Global Checkbox rounded corners (bo goc) */
input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  border: 2px solid var(--border-hover);
  border-radius: 6px;
  background-color: var(--card-bg-solid);
  cursor: pointer;
  position: relative;
  display: inline-block;
  vertical-align: middle;
  transition: all 0.2s ease;
}
input[type="checkbox"]:checked {
  background-color: var(--primary-blue);
  border-color: var(--primary-blue);
}
input[type="checkbox"]:checked::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 6px;
  width: 5px;
  height: 10px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

"""
        content = content[:start_idx] + proper_checkbox_css + content[end_idx:]
        with open('style.css', 'w', encoding='utf-8') as f:
            f.write(content)
