
import { useRef, useState } from 'react'
import './App.css'

const occupations = [
  { icon: '🌾', name: 'Farmer', detail: 'Farming and crop support' },
  { icon: '🛍️', name: 'Street Vendor', detail: 'Business and scheme support' },
  { icon: '👷', name: 'Daily Wage Worker', detail: 'Work and wage records' },
  { icon: '👩‍👩‍👧', name: 'SHG Member', detail: 'Savings and group records' },
  { icon: '🎣', name: 'Fisherman', detail: 'Fishing information and alerts' },
  { icon: '🧵', name: 'Artisan', detail: 'Products and business support' },
  { icon: '🏪', name: 'Shop Owner', detail: 'Sales and payment records' },
]

const services: Record<string, string[]> = {
  Farmer: ['Crop Guidance', 'Government Schemes', 'Weather Information', 'Farming Records'],
  'Street Vendor': ['Licence Information', 'Government Schemes', 'Business Records', 'Loan Guidance'],
  'Daily Wage Worker': ['Record Work Hours', 'Track Wages', 'Payment Records', 'Work History'],
  'SHG Member': ['Record Savings', 'Track Loans', 'Record Repayments', 'Group Transactions'],
  Fisherman: ['Weather Information', 'Fishing Updates', 'Safety Information', 'Daily Records'],
  Artisan: ['Create Product Listing', 'Business Promotion', 'Record Orders', 'Scheme Information'],
  'Shop Owner': ['Record Sales', 'Payment Records', 'Daily Business Summary', 'Stock Records'],
}

const languageCodes: Record<string, string> = {
  English: 'en-IN',
  ಕನ್ನಡ: 'kn-IN',
  हिन्दी: 'hi-IN',
  தமிழ்: 'ta-IN',
  తెలుగు: 'te-IN',
}

type Screen = 'welcome' | 'login' | 'signup' | 'home'

type SpeechRecognitionResult = {
  transcript: string
}

type SpeechRecognitionEvent = {
  results: ArrayLike<ArrayLike<SpeechRecognitionResult>>
}

type SpeechRecognitionInstance = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance
}

function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('welcome')
  const [selectedOccupation, setSelectedOccupation] = useState<string | null>(null)
  const [language, setLanguage] = useState('English')
  const [recognizedText, setRecognizedText] = useState('')
  const [aiAnswer, setAiAnswer] = useState('')
  const [voiceStatus, setVoiceStatus] = useState('Tap the microphone and start speaking.')
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [authMessage, setAuthMessage] = useState('')

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const requestInProgressRef = useRef(false)

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel()
    setIsSpeaking(false)
  }

  const speak = (message: string) => {
    if (!('speechSynthesis' in window)) {
      setVoiceStatus(message)
      requestInProgressRef.current = false
      return
    }

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(message)
    utterance.lang = languageCodes[language] || 'en-IN'

    utterance.onstart = () => setIsSpeaking(true)

    utterance.onend = () => {
      setIsSpeaking(false)
      requestInProgressRef.current = false
    }

    utterance.onerror = () => {
      setIsSpeaking(false)
      requestInProgressRef.current = false
    }

    window.speechSynthesis.speak(utterance)
  }



const cleanTextForSpeech = (text: string) => {
  return text
    // Remove Markdown headings
    .replace(/^#{1,6}\s*/gm, '')

    // Remove bold and italic markers
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/__/g, '')
    .replace(/_/g, '')

    // Remove inline code markers
    .replace(/`/g, '')

    // Remove bullet markers
    .replace(/^\s*[-+]\s+/gm, '')

    // Remove numbered list markers
    .replace(/^\s*\d+[.)]\s+/gm, '')

    // Convert currency into natural speech
    .replace(/₹\s*([\d,]+(?:\.\d+)?)/g, '$1 rupees')

    // Clean extra spaces and blank lines
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '. ')
    .trim()
}


const startListening = () => {
  if (requestInProgressRef.current || isListening) return

  const speechWindow = window as SpeechWindow
  const Recognition =
    speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition

  if (!Recognition) {
    setVoiceStatus(
      'Speech recognition is not supported in this browser. Please try Google Chrome.'
    )
    return
  }

  const recognition = new Recognition()
  recognitionRef.current = recognition

  recognition.lang = languageCodes[language] || 'en-IN'
  recognition.continuous = false
  recognition.interimResults = false

  recognition.onresult = async (event) => {
    const transcript = event.results[0][0].transcript

    setRecognizedText(transcript)
    setVoiceStatus('Understanding your question...')
    requestInProgressRef.current = true

    try {
      const response = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: transcript,
          language,
          occupation: selectedOccupation || 'Not specified',
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not get an answer.')
      }

      if (!data.answer) {
        throw new Error('The assistant returned an empty answer.')
      }

      setVoiceStatus('Here is your answer:')
      setAiAnswer(data.answer)
      speak(cleanTextForSpeech(data.answer))
    } catch (error) {
      console.error('Assistant error:', error)
      setVoiceStatus(
        'Sorry, I could not get an answer. Please check that the AI server is running and try again.'
      )
      requestInProgressRef.current = false
    }
  }

  recognition.onerror = (event) => {
    setVoiceStatus(`Voice recognition error: ${event.error}. Please try again.`)
    setIsListening(false)
    requestInProgressRef.current = false
  }

  recognition.onend = () => {
    setIsListening(false)
  }

  try {
    setIsListening(true)
    setVoiceStatus('Listening... Please speak now.')
    recognition.start()
  } catch {
    setVoiceStatus('Could not start the microphone. Please try again.')
    setIsListening(false)
    requestInProgressRef.current = false
  }
}

  const stopVoice = () => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    stopSpeaking()
    setIsListening(false)
    requestInProgressRef.current = false
    setVoiceStatus('Voice stopped. Tap the microphone when you are ready.')
  }

  const voiceButton = (
    <div className="voice-controls">
      <button
        className="voice-button"
        onClick={startListening}
        disabled={isListening || isSpeaking}
      >
        {isListening ? '🎙️ Listening...' : '🎤 Start Speaking'}
      </button>

      {(isSpeaking || isListening) && (
        <button className="stop-button" onClick={stopVoice}>
          ⏹ Stop
        </button>
      )}
    </div>
  )

  const handleAuthSubmit = (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  alert('Signup button is working!')
}

  return (
    <main className="app">
      <header className="navbar">
        <div className="brand">🌱 Livelihood Saathi</div>

        <select
          aria-label="Choose language"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
        >
          <option value="English">English</option>
          <option value="ಕನ್ನಡ">ಕನ್ನಡ</option>
          <option value="हिन्दी">हिन्दी</option>
          <option value="தமிழ்">தமிழ்</option>
          <option value="తెలుగు">తెలుగు</option>
        </select>
      </header>

      {currentScreen === 'welcome' && (
        <section className="hero auth-screen">
          <p className="eyebrow">YOUR VOICE. YOUR LIVELIHOOD. YOUR SAATHI.</p>
          <h1>Welcome to Livelihood Saathi</h1>
          <p>Your everyday livelihood assistant, ready to help.</p>

          <div className="auth-actions">
            <button onClick={() => { setAuthMessage(''); setCurrentScreen('login') }}>
              Login
            </button>
            <button onClick={() => { setAuthMessage(''); setCurrentScreen('signup') }}>
              Create Account
            </button>
            <button onClick={() => setCurrentScreen('home')}>
              Continue as Guest
            </button>
          </div>
        </section>
      )}

      {currentScreen === 'login' && (
        <section className="hero auth-screen">
          <h1>Welcome Back</h1>
          <p>Login to your Livelihood Saathi account.</p>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            <label htmlFor="loginEmail">Email or mobile number</label>
            <input id="loginEmail" type="text" placeholder="Enter email or mobile number" required />

            <label htmlFor="loginPassword">Password</label>
            <input id="loginPassword" type="password" placeholder="Enter password" required />

            <button type="submit">Login</button>
          </form>

          <button className="text-button" onClick={() => setAuthMessage('Password recovery will be connected with the authentication service.')}>
            Forgot Password?
          </button>

          <p>Don't have an account?</p>
          <button onClick={() => { setAuthMessage(''); setCurrentScreen('signup') }}>
            Create Account
          </button>

          <button className="text-button" onClick={() => { setAuthMessage(''); setCurrentScreen('welcome') }}>
            ← Back
          </button>

          {authMessage && <p role="status">{authMessage}</p>}
        </section>
      )}

      {currentScreen === 'signup' && (
        <section className="hero auth-screen">
          <h1>Create Your Account</h1>
          <p>Join Livelihood Saathi.</p>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            <label htmlFor="fullName">Full name</label>
            <input id="fullName" type="text" placeholder="Enter your full name" required />

            <label htmlFor="signupEmail">Email address</label>
            <input id="signupEmail" type="email" placeholder="Enter your email" required />

            <label htmlFor="mobile">Mobile number</label>
            <input id="mobile" type="tel" placeholder="Enter your mobile number" required />

            <label htmlFor="signupPassword">Password</label>
            <input id="signupPassword" type="password" placeholder="Create a password" required minLength={8} />

            <label htmlFor="confirmPassword">Confirm password</label>
            <input id="confirmPassword" type="password" placeholder="Confirm your password" required minLength={8} />

            <button type="submit">Create Account</button>
          </form>

          <p>Already have an account?</p>
          <button onClick={() => { setAuthMessage(''); setCurrentScreen('login') }}>
            Login
          </button>

          <button className="text-button" onClick={() => { setAuthMessage(''); setCurrentScreen('welcome') }}>
            ← Back
          </button>

          {authMessage && <p role="status">{authMessage}</p>}
        </section>
      )}

      {currentScreen === 'home' && (
        <>
          <section className="hero">
            <p className="eyebrow">YOUR VOICE. YOUR LIVELIHOOD. YOUR SAATHI.</p>
            <h1>How can we help you today?</h1>
            <p>
              A simple voice-first assistant for workers, farmers,
              entrepreneurs and communities.
            </p>

            {!selectedOccupation && voiceButton}

            <p className="helper">Speak naturally in your selected language.</p>
            <p className="helper" role="status">{voiceStatus}</p>

            {!selectedOccupation && recognizedText && (
  <p className="recognized-text">You said: {recognizedText}</p>
)}

            <button className="text-button" onClick={() => setCurrentScreen('welcome')}>
              Account options
            </button>
          </section>

          {!selectedOccupation ? (
            <section className="occupations">
              <h2>Choose your occupation</h2>
              <p>Select your work to explore services made for you.</p>

              <div className="occupation-grid">
                {occupations.map((item) => (
                  <button
                    className="occupation-card"
                    key={item.name}
                    onClick={() => {
                      setSelectedOccupation(item.name)
                      setRecognizedText('')
                      setVoiceStatus('Tap the microphone and start speaking.')
                    }}
                  >
                    <span className="occupation-icon">{item.icon}</span>
                    <strong>{item.name}</strong>
                    <span>{item.detail}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section className="dashboard">
              <button
                className="back-button"
                onClick={() => {
                  setSelectedOccupation(null)
                  setRecognizedText('')
                  setVoiceStatus('Tap the microphone and start speaking.')
                }}
              >
                ← Back to occupations
              </button>

              <div className="dashboard-heading">
                <p className="eyebrow">YOUR PERSONAL LIVELIHOOD ASSISTANT</p>
                <h1>Welcome, {selectedOccupation}!</h1>
                <p>How can Livelihood Saathi support your work today?</p>
              </div>

              <div className="voice-panel">
                <div className="voice-icon">🎙️</div>
                <h2>Tell us what you need</h2>
                <p>Speak naturally in your preferred language.</p>

                {voiceButton}

                <p className="helper" role="status">{voiceStatus}</p>

                {recognizedText && (
                  <p className="recognized-text">You said: {recognizedText}</p>
                )}
                {aiAnswer && (
  <div className="ai-answer">
    <h3>Livelihood Saathi's Answer</h3>
    <p>{aiAnswer}</p>
  </div>
)}
              </div>

              <div className="service-section">
                <h2>Services for you</h2>
                <p>Choose a service to get started.</p>

                <div className="service-grid">
                  {services[selectedOccupation].map((service, index) => (
                    <button className="service-card" key={service}>
                      <span>{['📋', '🌱', '📊', '💡'][index]}</span>
                      <strong>{service}</strong>
                      <span>Explore service →</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      <footer>
        Made with ❤️ to support everyday livelihoods across India.
      </footer>
    </main>
  )
}

export default App
