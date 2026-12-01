// ====== EDIT THIS FILE TO CUSTOMISE YOUR SITE ======
window.DUSTBIN_CONFIG = {
  locationName: "Green Residency, Block A",   // your location name
  binName: "Main dustbin (near gate)",

  // The 4 apartments. 'duty' rotation picks one per day to be "on duty".
  apartments: ["Apartment 101", "Apartment 102", "Apartment 201", "Apartment 202"],

  // Detection tuning
  checkEverySeconds: 3,        // how often the camera frame is analysed
  fullThreshold: 0.85,         // confidence (0-1) needed to call it "Full"
  confirmReads: 4,             // consecutive "Full" reads before alerting (avoids false alarms)
  rearmEmptyReads: 4,          // consecutive "Empty" reads needed to reset the alert
  cooldownMinutes: 30,         // minimum gap between repeat alerts while bin stays full

  // Phone push notifications via ntfy.sh (free, no account needed).
  // 1) Pick a long, hard-to-guess topic name. 2) Each resident installs the "ntfy"
  // app and subscribes to that topic. Leave "" to disable.
  ntfyTopic: "green-residency-dustbin-CHANGE-ME-8f3k29x",
  ntfyServer: "https://ntfy.sh"
};
