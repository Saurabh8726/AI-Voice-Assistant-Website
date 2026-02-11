const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
const btn = document.querySelector("#btn");

if (!SpeechRecognition) {
    console.warn('SpeechRecognition not supported in this browser');
    btn.addEventListener('click', () => {
        const msg = 'Speech recognition not supported in this browser. Please use Chrome and enable microphone permissions.';
        const abc = new SpeechSynthesisUtterance(msg);
        window.speechSynthesis.speak(abc);
        alert(msg);
    });
} else {
    try {
        recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        console.log(recognition);
    } catch (err) {
        console.error('Failed to create SpeechRecognition instance', err);
    }

    btn.addEventListener("click",()=>{
    
    // convert text to voice
    function speak(text){
        const abc = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(abc);
    }

    function handleCommands(command)
    {
        // helper: save, show, delete and clear notes; set simple reminders; and fetch jokes
        function saveNote(text){
            const notes = JSON.parse(localStorage.getItem('voice_notes') || '[]');
            notes.push({text, time: Date.now()});
            localStorage.setItem('voice_notes', JSON.stringify(notes));
        }
        function deleteLastNote(){
            const notes = JSON.parse(localStorage.getItem('voice_notes') || '[]');
            if (notes.length === 0) return false;
            notes.pop();
            localStorage.setItem('voice_notes', JSON.stringify(notes));
            return true;
        }
        function deleteNoteByIndex(idx){ // idx is 1-based
            const notes = JSON.parse(localStorage.getItem('voice_notes') || '[]');
            if (idx < 1 || idx > notes.length) return false;
            notes.splice(idx-1, 1);
            localStorage.setItem('voice_notes', JSON.stringify(notes));
            return true;
        }
        function clearNotes(){
            localStorage.removeItem('voice_notes');
        }
        function showNotes(){
            const notes = JSON.parse(localStorage.getItem('voice_notes') || '[]');
            
            const existing = document.getElementById('notes-overlay');
            if(existing) existing.remove();
            const overlay = document.createElement('div');
            overlay.id = 'notes-overlay';
            overlay.style = 'position:fixed;top:10%;left:50%;transform:translateX(-50%);background:#fff;padding:1rem;border:2px solid #000;max-width:90%;max-height:70%;overflow:auto;z-index:9999';
            overlay.innerHTML = '<button id="close-notes" style="float:right">Close</button><button id="clear-notes" style="float:left">Clear All</button><h3>Notes</h3>';
            overlay.style.background='#f0f0'
            const list = document.createElement('ul');
            notes.forEach((n,i) => {
                const li = document.createElement('li');
                const d = new Date(n.time);
                li.textContent = `${i+1}. ${n.text} — ${d.toLocaleString()}`;
                const del = document.createElement('button');
                del.textContent = 'Delete';
                del.style = 'margin-left:0.5rem';
                del.addEventListener('click', ()=>{ deleteNoteByIndex(i+1); showNotes(); });
                li.appendChild(del);
                list.appendChild(li);
            });
            overlay.appendChild(list);
            document.body.appendChild(overlay);
            document.getElementById('close-notes').addEventListener('click', ()=> overlay.remove());
            document.getElementById('clear-notes').addEventListener('click', ()=>{ clearNotes(); overlay.remove(); });
        }
        function setReminder(ms, text){
            setTimeout(()=>{ speak(`Reminder: ${text}`); alert(`Reminder: ${text}`); }, ms);
        }

        // existing navigation commands
        if(command.includes("open youtube")){
            speak("opening youtube...");
            window.open("https://www.youtube.com","_blank");
        } else if(command.includes("open facebook")){
            speak("opening facebook...");
            window.open("https://www.facebook.com","_blank");
        } else if(command.includes("open instagram")){
            speak("opening instagram...");
            window.open("https://www.instagram.com","_blank");
        } else if(command.includes("open whatsapp")){
            speak("opening whatsapp...");
            window.open("https://www.whatsapp.com","_blank");
        } else if(command.includes("open google")){
            speak("opening google...");
            window.open("https://www.google.com","_blank");
        }

        // new and improved commands
        else if (/^take (a )?note (.+)/i.test(command)){
            const note = command.match(/^take (a )?note (.+)/i)[2];
            saveNote(note);
            speak("note saved");
        } else if (command.includes("show notes") || command.includes("display notes")){
            speak("showing your notes");
            showNotes();
        } else if (command.includes("delete last note")){
            const ok = deleteLastNote();
            speak(ok?"Deleted last note":"No notes to delete");
        } else if (/^delete note (\d+)/i.test(command)){
            const idx = parseInt(command.match(/^delete note (\d+)/i)[1],10);
            const ok = deleteNoteByIndex(idx);
            speak(ok?`Deleted note ${idx}`:`Could not find note ${idx}`);
        } else if (command.includes("clear notes") || command.includes("delete all notes") || command.includes("remove all notes")){
            clearNotes();
            speak("All notes cleared");
        } else if (/^remind me in (\d+)\s?(seconds|minutes|hours?) (.+)/i.test(command)){
            const m = command.match(/^remind me in (\d+)\s?(seconds|minutes|hours?) (.+)/i);
            const num = parseInt(m[1],10);
            const unit = m[2];
            const text = m[3];
            const ms = num * (unit.startsWith('hour')?3600000:unit.startsWith('minute')?60000:1000);
            setReminder(ms, text);
            speak(`Okay, I will remind you in ${num} ${unit}`);
        } else if (command.includes("tell me a joke") || command.includes("tell a joke")){
            speak("Here's a joke");
            // try fetching from an external jokes API, fallback to local jokes on error
            fetch('https://official-joke-api.appspot.com/random_joke')
                .then(r => r.json())
                .then(data => {
                    const j = data.setup? `${data.setup} ... ${data.punchline}` : (data.joke || 'Sorry, I could not get a joke.');
                    speak(j);
                })
                .catch(() => {
                    const fallback = [
                        "Why did the scarecrow win an award? Because he was outstanding in his field.",
                        "I told my computer I needed a break, and it said 'No problem — I'll go to sleep.'",
                        "Why don't scientists trust atoms? Because they make up everything."
                    ];
                    const j = fallback[Math.floor(Math.random()*fallback.length)];
                    speak(j);
                });
        } else if (/^search (.+)/i.test(command)){
            const q = command.match(/^search (.+)/i)[1];
            speak(`Searching for ${q}`);
            window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}` ,"_blank");
        } else {
            speak("searching on google");
            window.open(`https://www.google.com/search?q=${encodeURIComponent(command)}`,"_blank");
        }
    }
   
    speak("Hello, how can I help you");
    setTimeout(()=>{
        btn.innerHTML="Listening...";
        btn.style.backgroundColor="red";
        recognition.start();
    },2000);
    

    if (recognition) {
        recognition.onresult = (event)=> {
           const command = event.results[0][0].transcript.toLowerCase();
           handleCommands(command);
        };

        // Use onend so UI resets even when no speech is detected
        recognition.onend = ()=>{
            btn.innerHTML="🎤Start Listening";
            btn.style.backgroundColor="green";
        };

        recognition.onerror = (err)=>{
            console.error('SpeechRecognition error', err);
            btn.innerHTML="🎤Start Listening";
            btn.style.backgroundColor="green";
            speak('There was an error with speech recognition');
        };
    }

});

}