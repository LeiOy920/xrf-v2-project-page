// Lan et al., DOI 10.1145/3749521. Original units and reported precision.
const paper = {
  "fig-15": [
    {
      "case": "1",
      "devices": "right_wrist_watch",
      "mAP@0.50": "95.88",
      "mAP@0.55": "95.32",
      "mAP@0.60": "93.52",
      "mAP@0.65": "90.90",
      "mAP@0.70": "85.02",
      "mAP@0.75": "76.06",
      "mAP@0.80": "60.50",
      "mAP@0.85": "40.57",
      "mAP@0.90": "17.40",
      "mAP@0.95": "2.93",
      "mAP@avg": "65.81"
    },
    {
      "case": "2",
      "devices": "left_wrist_watch",
      "mAP@0.50": "94.07",
      "mAP@0.55": "93.03",
      "mAP@0.60": "91.17",
      "mAP@0.65": "87.33",
      "mAP@0.70": "79.99",
      "mAP@0.75": "67.60",
      "mAP@0.80": "51.39",
      "mAP@0.85": "27.82",
      "mAP@0.90": "10.97",
      "mAP@0.95": "1.75",
      "mAP@avg": "60.51"
    },
    {
      "case": "3",
      "devices": "right_pocket_phone",
      "mAP@0.50": "80.99",
      "mAP@0.55": "79.94",
      "mAP@0.60": "77.65",
      "mAP@0.65": "74.81",
      "mAP@0.70": "71.11",
      "mAP@0.75": "64.19",
      "mAP@0.80": "53.78",
      "mAP@0.85": "37.90",
      "mAP@0.90": "19.02",
      "mAP@0.95": "2.86",
      "mAP@avg": "56.22"
    },
    {
      "case": "4",
      "devices": "left_pocket_phone",
      "mAP@0.50": "91.91",
      "mAP@0.55": "90.38",
      "mAP@0.60": "85.54",
      "mAP@0.65": "79.48",
      "mAP@0.70": "68.81",
      "mAP@0.75": "54.26",
      "mAP@0.80": "35.51",
      "mAP@0.85": "18.48",
      "mAP@0.90": "7.98",
      "mAP@0.95": "1.16",
      "mAP@avg": "53.35"
    },
    {
      "case": "5",
      "devices": "earbuds",
      "mAP@0.50": "85.76",
      "mAP@0.55": "83.82",
      "mAP@0.60": "80.99",
      "mAP@0.65": "76.34",
      "mAP@0.70": "70.48",
      "mAP@0.75": "56.36",
      "mAP@0.80": "43.89",
      "mAP@0.85": "29.39",
      "mAP@0.90": "13.03",
      "mAP@0.95": "2.76",
      "mAP@avg": "54.28"
    },
    {
      "case": "6",
      "devices": "glasses",
      "mAP@0.50": "89.06",
      "mAP@0.55": "88.14",
      "mAP@0.60": "86.48",
      "mAP@0.65": "83.64",
      "mAP@0.70": "75.66",
      "mAP@0.75": "66.33",
      "mAP@0.80": "50.27",
      "mAP@0.85": "30.88",
      "mAP@0.90": "9.77",
      "mAP@0.95": "1.42",
      "mAP@avg": "58.16"
    },
    {
      "case": "7",
      "devices": "wifi",
      "mAP@0.50": "65.40",
      "mAP@0.55": "60.51",
      "mAP@0.60": "54.67",
      "mAP@0.65": "47.75",
      "mAP@0.70": "34.70",
      "mAP@0.75": "24.68",
      "mAP@0.80": "13.17",
      "mAP@0.85": "5.52",
      "mAP@0.90": "1.67",
      "mAP@0.95": "0.32",
      "mAP@avg": "30.84"
    },
    {
      "case": "8",
      "devices": "right_wrist_watch|wifi",
      "mAP@0.50": "95.58",
      "mAP@0.55": "95.07",
      "mAP@0.60": "93.77",
      "mAP@0.65": "88.44",
      "mAP@0.70": "85.46",
      "mAP@0.75": "77.62",
      "mAP@0.80": "67.22",
      "mAP@0.85": "49.08",
      "mAP@0.90": "26.28",
      "mAP@0.95": "4.91",
      "mAP@avg": "68.34"
    },
    {
      "case": "9",
      "devices": "right_wrist_watch|right_pocket_phone",
      "mAP@0.50": "95.19",
      "mAP@0.55": "94.60",
      "mAP@0.60": "92.87",
      "mAP@0.65": "90.86",
      "mAP@0.70": "86.38",
      "mAP@0.75": "78.39",
      "mAP@0.80": "65.48",
      "mAP@0.85": "46.95",
      "mAP@0.90": "18.51",
      "mAP@0.95": "4.58",
      "mAP@avg": "67.38"
    },
    {
      "case": "10",
      "devices": "right_pocket_phone|earbuds",
      "mAP@0.50": "91.03",
      "mAP@0.55": "89.70",
      "mAP@0.60": "87.84",
      "mAP@0.65": "82.18",
      "mAP@0.70": "78.23",
      "mAP@0.75": "71.02",
      "mAP@0.80": "57.76",
      "mAP@0.85": "37.97",
      "mAP@0.90": "18.55",
      "mAP@0.95": "4.59",
      "mAP@avg": "61.89"
    },
    {
      "case": "11",
      "devices": "right_pocket_phone|glasses",
      "mAP@0.50": "92.40",
      "mAP@0.55": "91.80",
      "mAP@0.60": "90.77",
      "mAP@0.65": "87.64",
      "mAP@0.70": "84.49",
      "mAP@0.75": "76.19",
      "mAP@0.80": "65.69",
      "mAP@0.85": "49.87",
      "mAP@0.90": "28.32",
      "mAP@0.95": "7.66",
      "mAP@avg": "67.48"
    },
    {
      "case": "12",
      "devices": "right_wrist_watch|glasses",
      "mAP@0.50": "94.86",
      "mAP@0.55": "94.02",
      "mAP@0.60": "93.50",
      "mAP@0.65": "91.69",
      "mAP@0.70": "89.33",
      "mAP@0.75": "82.84",
      "mAP@0.80": "71.61",
      "mAP@0.85": "52.37",
      "mAP@0.90": "22.11",
      "mAP@0.95": "3.06",
      "mAP@avg": "69.54"
    },
    {
      "case": "13",
      "devices": "right_wrist_watch|right_pocket_phone|wifi",
      "mAP@0.50": "95.29",
      "mAP@0.55": "94.60",
      "mAP@0.60": "93.57",
      "mAP@0.65": "92.19",
      "mAP@0.70": "89.82",
      "mAP@0.75": "83.28",
      "mAP@0.80": "68.06",
      "mAP@0.85": "44.47",
      "mAP@0.90": "18.34",
      "mAP@0.95": "2.76",
      "mAP@avg": "68.24"
    },
    {
      "case": "14",
      "devices": "right_wrist_watch|right_pocket_phone|earbuds",
      "mAP@0.50": "94.36",
      "mAP@0.55": "94.15",
      "mAP@0.60": "92.62",
      "mAP@0.65": "90.66",
      "mAP@0.70": "87.59",
      "mAP@0.75": "80.33",
      "mAP@0.80": "68.98",
      "mAP@0.85": "51.75",
      "mAP@0.90": "31.19",
      "mAP@0.95": "10.64",
      "mAP@avg": "70.23"
    },
    {
      "case": "15",
      "devices": "right_wrist_watch|right_pocket_phone|glasses",
      "mAP@0.50": "93.05",
      "mAP@0.55": "92.76",
      "mAP@0.60": "91.91",
      "mAP@0.65": "90.15",
      "mAP@0.70": "86.76",
      "mAP@0.75": "81.01",
      "mAP@0.80": "69.77",
      "mAP@0.85": "54.25",
      "mAP@0.90": "37.55",
      "mAP@0.95": "17.17",
      "mAP@avg": "71.44"
    },
    {
      "case": "16",
      "devices": "right_pocket_phone|earbuds|glasses",
      "mAP@0.50": "96.22",
      "mAP@0.55": "95.16",
      "mAP@0.60": "94.43",
      "mAP@0.65": "92.24",
      "mAP@0.70": "89.17",
      "mAP@0.75": "79.57",
      "mAP@0.80": "68.14",
      "mAP@0.85": "47.16",
      "mAP@0.90": "22.77",
      "mAP@0.95": "4.58",
      "mAP@avg": "68.94"
    },
    {
      "case": "17",
      "devices": "right_wrist_watch|right_pocket_phone|glasses|wifi",
      "mAP@0.50": "96.36",
      "mAP@0.55": "95.87",
      "mAP@0.60": "95.26",
      "mAP@0.65": "93.23",
      "mAP@0.70": "90.65",
      "mAP@0.75": "87.08",
      "mAP@0.80": "75.10",
      "mAP@0.85": "59.85",
      "mAP@0.90": "38.74",
      "mAP@0.95": "11.36",
      "mAP@avg": "74.35"
    },
    {
      "case": "18",
      "devices": "right_wrist_watch|right_pocket_phone|earbuds|glasses",
      "mAP@0.50": "96.82",
      "mAP@0.55": "96.51",
      "mAP@0.60": "96.23",
      "mAP@0.65": "95.31",
      "mAP@0.70": "92.84",
      "mAP@0.75": "84.06",
      "mAP@0.80": "73.08",
      "mAP@0.85": "54.41",
      "mAP@0.90": "26.99",
      "mAP@0.95": "3.95",
      "mAP@avg": "72.02"
    },
    {
      "case": "19",
      "devices": "right_wrist_watch|right_pocket_phone|earbuds|glasses|wifi",
      "mAP@0.50": "96.51",
      "mAP@0.55": "95.82",
      "mAP@0.60": "95.44",
      "mAP@0.65": "94.23",
      "mAP@0.70": "92.00",
      "mAP@0.75": "86.98",
      "mAP@0.80": "80.26",
      "mAP@0.85": "62.57",
      "mAP@0.90": "41.40",
      "mAP@0.95": "29.00",
      "mAP@avg": "77.42"
    },
    {
      "case": "20",
      "devices": "right_wrist_watch|left_wrist_watch|right_pocket_phone|left_pocket_phone|earbuds|glasses",
      "mAP@0.50": "97.48",
      "mAP@0.55": "97.33",
      "mAP@0.60": "96.77",
      "mAP@0.65": "92.02",
      "mAP@0.70": "89.02",
      "mAP@0.75": "84.29",
      "mAP@0.80": "76.69",
      "mAP@0.85": "60.04",
      "mAP@0.90": "41.98",
      "mAP@0.95": "18.64",
      "mAP@avg": "75.43"
    },
    {
      "case": "21",
      "devices": "right_wrist_watch|left_wrist_watch|right_pocket_phone|left_pocket_phone|earbuds|glasses|wifi",
      "mAP@0.50": "96.67",
      "mAP@0.55": "96.23",
      "mAP@0.60": "95.68",
      "mAP@0.65": "94.53",
      "mAP@0.70": "92.02",
      "mAP@0.75": "88.66",
      "mAP@0.80": "77.92",
      "mAP@0.85": "63.96",
      "mAP@0.90": "46.53",
      "mAP@0.95": "35.13",
      "mAP@avg": "78.74"
    }
  ],
  "table-02": [
    {
      "scene": "Dining room",
      "order": "1",
      "action": "Walk (towards the cabinet, towards the chair)"
    },
    {
      "scene": "Dining room",
      "order": "2",
      "action": "Sit down"
    },
    {
      "scene": "Dining room",
      "order": "3",
      "action": "Stand up"
    },
    {
      "scene": "Dining room",
      "order": "4",
      "action": "Pour water into the cup"
    },
    {
      "scene": "Dining room",
      "order": "5",
      "action": "Drink water"
    },
    {
      "scene": "Dining room",
      "order": "6",
      "action": "Take medicine"
    },
    {
      "scene": "Dining room",
      "order": "7",
      "action": "Pick up things"
    },
    {
      "scene": "Dining room",
      "order": "8",
      "action": "Take the fruits from the cabinet"
    },
    {
      "scene": "Dining room",
      "order": "9",
      "action": "Cut fruits"
    },
    {
      "scene": "Dining room",
      "order": "10",
      "action": "Eat fruits"
    },
    {
      "scene": "Dining room",
      "order": "11",
      "action": "Wash hands"
    },
    {
      "scene": "Dining room",
      "order": "12",
      "action": "Throw waste"
    },
    {
      "scene": "Dining room",
      "order": "13",
      "action": "Wipe the table"
    },
    {
      "scene": "Dining room",
      "order": "14",
      "action": "Stretch when sitting"
    },
    {
      "scene": "Study room",
      "order": "1",
      "action": "Walk (towards the door, towards the chair, towards the blackboard)"
    },
    {
      "scene": "Study room",
      "order": "2",
      "action": "Sit down"
    },
    {
      "scene": "Study room",
      "order": "3",
      "action": "Stand up"
    },
    {
      "scene": "Study room",
      "order": "4",
      "action": "Pour water into the cup"
    },
    {
      "scene": "Study room",
      "order": "5",
      "action": "Drink water"
    },
    {
      "scene": "Study room",
      "order": "6",
      "action": "Take medicine"
    },
    {
      "scene": "Study room",
      "order": "7",
      "action": "Turn on and off the desk lamp"
    },
    {
      "scene": "Study room",
      "order": "8",
      "action": "Operate the mouse"
    },
    {
      "scene": "Study room",
      "order": "9",
      "action": "Write"
    },
    {
      "scene": "Study room",
      "order": "10",
      "action": "Operate the keyboard"
    },
    {
      "scene": "Study room",
      "order": "11",
      "action": "Read a book"
    },
    {
      "scene": "Study room",
      "order": "12",
      "action": "Open an envelope"
    },
    {
      "scene": "Study room",
      "order": "13",
      "action": "Answer the phone"
    },
    {
      "scene": "Study room",
      "order": "14",
      "action": "Stretch when standing"
    },
    {
      "scene": "Study room",
      "order": "15",
      "action": "Write on the blackboard"
    },
    {
      "scene": "Bedroom",
      "order": "1",
      "action": "Walk (towards the bed, towards the window)"
    },
    {
      "scene": "Bedroom",
      "order": "2",
      "action": "Get up"
    },
    {
      "scene": "Bedroom",
      "order": "3",
      "action": "Sit down"
    },
    {
      "scene": "Bedroom",
      "order": "4",
      "action": "Lie down"
    },
    {
      "scene": "Bedroom",
      "order": "5",
      "action": "Stand up"
    },
    {
      "scene": "Bedroom",
      "order": "6",
      "action": "Read a book"
    },
    {
      "scene": "Bedroom",
      "order": "7",
      "action": "Pour water into the cup"
    },
    {
      "scene": "Bedroom",
      "order": "8",
      "action": "Drink water"
    },
    {
      "scene": "Bedroom",
      "order": "9",
      "action": "Take medicine"
    },
    {
      "scene": "Bedroom",
      "order": "10",
      "action": "Stretch when standing"
    },
    {
      "scene": "Bedroom",
      "order": "11",
      "action": "Use phone"
    },
    {
      "scene": "Bedroom",
      "order": "12",
      "action": "Open and close windows"
    },
    {
      "scene": "Bedroom",
      "order": "13",
      "action": "Open and close curtains"
    },
    {
      "scene": "Bedroom",
      "order": "14",
      "action": "Water plants"
    },
    {
      "scene": "Bedroom",
      "order": "15",
      "action": "Stand still"
    },
    {
      "scene": "Bedroom",
      "order": "16",
      "action": "Lying still"
    }
  ],
  "table-03": [
    {
      "scene": "Dining room",
      "train_sequences": "244",
      "train_duration": "4h39min41s",
      "test_sequences": "61",
      "test_duration": "1h8min40s",
      "total_sequences": "305"
    },
    {
      "scene": "Study room",
      "train_sequences": "256",
      "train_duration": "5h0min31s",
      "test_sequences": "64",
      "test_duration": "1h16min15s",
      "total_sequences": "320"
    },
    {
      "scene": "Bedroom",
      "train_sequences": "182",
      "train_duration": "3h19min8s",
      "test_sequences": "46",
      "test_duration": "51min53s",
      "total_sequences": "228"
    },
    {
      "scene": "Total",
      "train_sequences": "682",
      "train_duration": "12h59min20s",
      "test_sequences": "171",
      "test_duration": "3h16min48s",
      "total_sequences": "853"
    }
  ],
  "table-04": [
    {
      "model": "TemporalMaxer",
      "mAP@0.50": "89.59",
      "mAP@0.55": "86.70",
      "mAP@0.60": "81.23",
      "mAP@0.65": "69.06",
      "mAP@0.70": "54.82",
      "mAP@0.75": "39.60",
      "mAP@0.80": "24.91",
      "mAP@0.85": "11.84",
      "mAP@0.90": "4.13",
      "mAP@0.95": "0.77",
      "mAP@avg": "46.27",
      "params_M": "9.73",
      "GFLOPs": "7.93"
    },
    {
      "model": "ActionFormer",
      "mAP@0.50": "90.56",
      "mAP@0.55": "87.94",
      "mAP@0.60": "83.28",
      "mAP@0.65": "77.59",
      "mAP@0.70": "68.60",
      "mAP@0.75": "54.94",
      "mAP@0.80": "37.09",
      "mAP@0.85": "18.65",
      "mAP@0.90": "5.89",
      "mAP@0.95": "0.76",
      "mAP@avg": "52.53",
      "params_M": "47.66",
      "GFLOPs": "15.70"
    },
    {
      "model": "TriDet",
      "mAP@0.50": "92.90",
      "mAP@0.55": "91.34",
      "mAP@0.60": "89.51",
      "mAP@0.65": "83.37",
      "mAP@0.70": "77.91",
      "mAP@0.75": "67.50",
      "mAP@0.80": "51.46",
      "mAP@0.85": "31.19",
      "mAP@0.90": "11.61",
      "mAP@0.95": "2.28",
      "mAP@avg": "59.91",
      "params_M": "16.12",
      "GFLOPs": "8.94"
    },
    {
      "model": "UWiFiAction",
      "mAP@0.50": "87.59",
      "mAP@0.55": "86.32",
      "mAP@0.60": "84.12",
      "mAP@0.65": "81.94",
      "mAP@0.70": "78.33",
      "mAP@0.75": "66.77",
      "mAP@0.80": "53.11",
      "mAP@0.85": "34.23",
      "mAP@0.90": "13.17",
      "mAP@0.95": "1.84",
      "mAP@avg": "58.74",
      "params_M": "6.24",
      "GFLOPs": ""
    },
    {
      "model": "WiFiTAD",
      "mAP@0.50": "95.34",
      "mAP@0.55": "94.71",
      "mAP@0.60": "94.32",
      "mAP@0.65": "92.83",
      "mAP@0.70": "86.32",
      "mAP@0.75": "81.75",
      "mAP@0.80": "73.62",
      "mAP@0.85": "57.73",
      "mAP@0.90": "36.69",
      "mAP@0.95": "19.14",
      "mAP@avg": "73.25",
      "params_M": "121.06",
      "GFLOPs": "44.81"
    },
    {
      "model": "ActionMamba",
      "mAP@0.50": "95.05",
      "mAP@0.55": "94.84",
      "mAP@0.60": "94.10",
      "mAP@0.65": "92.81",
      "mAP@0.70": "91.54",
      "mAP@0.75": "84.63",
      "mAP@0.80": "76.56",
      "mAP@0.85": "57.54",
      "mAP@0.90": "26.89",
      "mAP@0.95": "4.35",
      "mAP@avg": "71.83",
      "params_M": "29.35",
      "GFLOPs": "11.91"
    },
    {
      "model": "XRFMamba",
      "mAP@0.50": "96.67",
      "mAP@0.55": "96.23",
      "mAP@0.60": "95.68",
      "mAP@0.65": "94.53",
      "mAP@0.70": "92.02",
      "mAP@0.75": "88.66",
      "mAP@0.80": "77.92",
      "mAP@0.85": "63.96",
      "mAP@0.90": "46.53",
      "mAP@0.95": "35.13",
      "mAP@avg": "78.74",
      "params_M": "78.38",
      "GFLOPs": "43.49"
    }
  ],
  "appendix-e1": {
    "source": "Appendix E.1, p. 38",
    "scene": "Bedroom",
    "prompt": "#### You are an intelligent action summarization agent. #### This is an action sequence that occurred in the bedroom: the user did the action of walking, with a start time of 0.0 and an end time of 5.0; the user did the action of sitting down, with a start time of 5.0 and an end time of 13.0; the user did the action of reading a book, with a start time of 13.0 and an end time of 22.0; the user did the action of pouring water into the cup, with a start time of 22.0 and an end time of 27.0; the user did the action of taking medicine, with a start time of 27.0 and an end time of 40.0; the user did the action of lying, with a start time of 40.0 and an end time of 46.0; the user did the action of using the phone, with a start time of 46.0 and an end time of 60.0; the user did the action of getting up, with a start time of 60.0 and an end time of 68.0. #### Please answer whether the user read a book before lying down during this period?",
    "actions": [
      {
        "action": "walking",
        "start_s": 0.0,
        "end_s": 5.0
      },
      {
        "action": "sitting down",
        "start_s": 5.0,
        "end_s": 13.0
      },
      {
        "action": "reading a book",
        "start_s": 13.0,
        "end_s": 22.0
      },
      {
        "action": "pouring water into the cup",
        "start_s": 22.0,
        "end_s": 27.0
      },
      {
        "action": "taking medicine",
        "start_s": 27.0,
        "end_s": 40.0
      },
      {
        "action": "lying",
        "start_s": 40.0,
        "end_s": 46.0
      },
      {
        "action": "using the phone",
        "start_s": 46.0,
        "end_s": 60.0
      },
      {
        "action": "getting up",
        "start_s": 60.0,
        "end_s": 68.0
      }
    ],
    "question": "Please answer whether the user read a book before lying down during this period?",
    "answers": {
      "ChatGPT-4o": "Yes, the user read a book before lying down during this period. The action of reading a book occurred from 13 to 22. The action of lying down occurred from 40 to 46. Therefore, reading the book happened before lying down.",
      "Qwen2.5-Plus": "Yes, the user read a book before lying down during this period. According to the sequence of actions: The user started reading a book at 13 and ended at 22. The user then performed other actions (pouring water, taking medicine) before starting to lie down at 40. Since the action of reading a book occurred before the action of lying down, the answer is yes, the user did read a book before lying down.",
      "DeepSeek-V3": "Yes, the user read a book before lying down during this period. The action of reading a book occurred from 13 to 22, and the action of lying down occurred from 40 to 46. Therefore, the user read a book before lying down."
    }
  },
  "appendix-e2": {
    "source": "Appendix E.2, pp. 38–39",
    "questions": [
      {
        "id": 1,
        "question": "Please answer the number of times the user has consumed water during this period?"
      },
      {
        "id": 2,
        "question": "Please answer whether the user has been drinking water during this period?"
      },
      {
        "id": 3,
        "question": "Please answer whether the user has taken medication during this period?"
      },
      {
        "id": 4,
        "question": "Please answer the number of times the user has taken medication during this period?"
      },
      {
        "id": 5,
        "question": "Please answer whether the user has been reading during this period?"
      },
      {
        "id": 6,
        "question": "Please answer whether the user read a book before lying down during this period?"
      },
      {
        "id": 7,
        "question": "Please answer the number of times the user watered the plants during this period?"
      },
      {
        "id": 8,
        "question": "Please answer whether the user watered the plants during this period?"
      },
      {
        "id": 9,
        "question": "Please answer whether the user has opened windows for ventilation during this period?"
      },
      {
        "id": 10,
        "question": "Please answer whether the user was playing with their phone while lying in bed during this period?"
      },
      {
        "id": 11,
        "question": "Please answer whether the user has been walking during this period?"
      },
      {
        "id": 12,
        "question": "Please answer the number of times the user has stretched during this period?"
      },
      {
        "id": 13,
        "question": "Please answer whether the user has eaten fruits during this period?"
      },
      {
        "id": 14,
        "question": "Please answer the number of times the user has eaten fruits during this period?"
      },
      {
        "id": 15,
        "question": "Please answer whether the user has wiped the table during this period?"
      },
      {
        "id": 16,
        "question": "Please answer whether the user has thrown away garbage during this period?"
      },
      {
        "id": 17,
        "question": "Please answer whether the user washed their hands before eating fruits during this period?"
      },
      {
        "id": 18,
        "question": "Please answer whether the user washed their hands after eating fruits during this period?"
      },
      {
        "id": 19,
        "question": "Please answer whether the user has washed their hands after littering during this period?"
      },
      {
        "id": 20,
        "question": "Please answer whether the user has washed their hands after wiping the table during this period?"
      },
      {
        "id": 21,
        "question": "Please answer how many times the user washed their hands during this period?"
      },
      {
        "id": 22,
        "question": "Please answer whether the user operated the mouse during this period?"
      },
      {
        "id": 23,
        "question": "Please answer whether the user operated the keyboard during this period?"
      },
      {
        "id": 24,
        "question": "Please answer whether the user has opened the envelope during this period?"
      },
      {
        "id": 25,
        "question": "Please answer whether the user has turned on the desk lamp during this period?"
      },
      {
        "id": 26,
        "question": "Please answer whether the user answered the phone during this period?"
      },
      {
        "id": 27,
        "question": "Please answer the number of times the user answered the phone during this period?"
      }
    ]
  }
};
