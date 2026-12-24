# Login Authentication FSM Simulator

A login workflow (username, password, OTP, lockout) modelled as a deterministic finite automaton (DFA). Built with HTML, CSS and JavaScript for Theory of Computation (BCS503), Bangalore Institute of Technology.

## Features
- Register and sign in through a portal-style screen with a simulated SMS OTP
- Live state diagram showing every transition, including self-loops
- Scenario playback: previous, play/pause, next and speed control
- Transition history with CSV export
- Second DFA that validates usernames: `[a-z][a-z0-9_]{2,11}`
- Table-filling check showing the login DFA is minimal
- Built-in login and username test cases

## The automaton
M = (Q, Σ, δ, q0, F)

| Part | Value |
|---|---|
| Q | q0, P0, P1, P2, OT, AU, LK |
| Σ | u+, u-, p+, p-, o+, o-, logout, reset |
| Start state | q0 |
| F | { AU } |

`u` is the username check, `p` the password check and `o` the OTP check. `+` means passed and `-` means failed. P0, P1 and P2 record 0, 1 and 2 wrong passwords; the third wrong password, or one wrong OTP, leads to LK.

## Run it
Download or clone the repository and open `index.html` in Chrome or Edge. No installation is needed.

## Files
- `index.html`: page layout
- `style.css`: design
- `script.js`: DFA, accounts, simulation and tests

## Limitations
This is a teaching simulation, **not secure authentication**. Accounts are kept in the browser's local storage, all checks run on the client, and the OTP is shown on screen. Do not enter a real password.

## Team
- Rohan
- Add your teammate's name
