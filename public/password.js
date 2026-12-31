// The page that opens from Grassroots emails: new password, confirm email.
(function () {
  var at = function (id) { return document.getElementById(id); };
  var ask = new URLSearchParams(location.search);
  var mode = ask.get("mode"), code = ask.get("oobCode"), key = ask.get("apiKey");
  // Keep the one-time code out of the address bar and the history.
  history.replaceState(null, "", location.pathname);
  var say = function (title, words, home) {
    at("title").textContent = title;
    at("words").textContent = words;
    at("form").hidden = true;
    at("home").hidden = !home;
  };
  var call = function (what, body) {
    return fetch("https://identitytoolkit.googleapis.com/v1/accounts:" + what + "?key=" + encodeURIComponent(key), {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    }).then(function (answer) {
      return answer.json().then(function (data) {
        if (!answer.ok) throw new Error((data.error && data.error.message) || "");
        return data;
      });
    });
  };
  var old = function (error) {
    if (/OOB_CODE|INVALID|USER_/.test(error.message)) say("This link is too old", "Open Grassroots, tap Join or sign in, and ask for a new link.", true);
    else say("No internet?", "Check your internet, then open the link in the email again.", true);
  };
  if (!code || !key) return say("This link does not work", "Open Grassroots, tap Join or sign in, and ask for a new link.", true);
  if (mode !== "resetPassword") {
    return void call("update", { oobCode: code }).then(function () {
      say(mode === "recoverEmail" ? "Your old email is back" : "Your email is confirmed", "You can go back to Grassroots.", true);
    }).catch(old);
  }
  call("resetPassword", { oobCode: code }).then(function (data) {
    at("title").textContent = "Make a new password";
    at("words").textContent = "For " + data.email;
    at("who").value = data.email;
    at("form").hidden = false;
  }).catch(old);
  at("see").onchange = function () { at("new").type = this.checked ? "text" : "password"; };
  at("form").onsubmit = function (event) {
    event.preventDefault();
    var problem = at("problem"), button = at("save"), word = at("new").value;
    var show = function (words) { problem.textContent = words; problem.hidden = false; button.disabled = false; button.textContent = "Save password"; };
    if (word.length < 8) return show("Use at least 8 letters or numbers.");
    problem.hidden = true; button.disabled = true; button.textContent = "Saving...";
    call("resetPassword", { oobCode: code, newPassword: word }).then(function () {
      say("Password saved", "Sign in with your new password.", true);
    }).catch(function (error) {
      if (/OOB_CODE/.test(error.message)) old(error);
      else show(/PASSWORD/.test(error.message) ? "Choose a stronger password." : "That did not work. Check your internet and try again.");
    });
  };
})();
