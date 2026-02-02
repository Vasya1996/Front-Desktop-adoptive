// Function to set a cookie
const setCookie = (name: string, value: string, days: number) => {
    console.log(`[setCookie] Setting cookie: ${name}`);
    console.log(`[setCookie] Value length: ${value?.length || 0}`);
    console.log(`[setCookie] Days: ${days}`);
    console.log(`[setCookie] Current hostname: ${window.location.hostname}`);
    console.log(`[setCookie] Current protocol: ${window.location.protocol}`);
    
    let expires = "";
    if (days) {
      const date = new Date();
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
      expires = "; expires=" + date.toUTCString();
      console.log(`[setCookie] Expires: ${date.toUTCString()}`);
    }
    
    // Check if we're on HTTPS - if not, don't use Secure flag
    const isHttps = window.location.protocol === 'https:';
    const secureFlag = isHttps ? '; Secure' : '';
    console.log(`[setCookie] Using Secure flag: ${isHttps}`);
    
    const cookieString = name + "=" + (value || "")  + expires + "; path=/" + secureFlag;
    console.log(`[setCookie] Cookie string: ${name}=${value.substring(0, 20)}...${expires}; path=/${secureFlag}`);
    
    document.cookie = cookieString;
    console.log(`[setCookie] Cookie set. All cookies now: ${document.cookie}`);
    
    // Verify cookie was set
    const verifyValue = getCookie(name);
    if (!verifyValue) {
      console.error(`[setCookie] FAILED to set cookie ${name}. Secure flag might not work in non-HTTPS environment.`);
      console.error(`[setCookie] Attempted cookie string: ${cookieString}`);
    } else {
      console.log(`[setCookie] SUCCESS! Cookie ${name} verified: ${verifyValue.substring(0, 20)}...`);
    }
  };

// Function to get a cookie
const getCookie = (name: string): string | null => {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  
  for(let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) {
      const value = c.substring(nameEQ.length, c.length);
      return value;
    }
  }
  return null;
};

// Function to remove a cookie
const removeCookie = (name: string) => {
  // Set the cookie with an expiration date in the past
  document.cookie = name + '=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT; Secure';
};

export { setCookie, getCookie, removeCookie };
  