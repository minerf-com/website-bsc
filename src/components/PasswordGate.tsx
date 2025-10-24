'use client'
import React, { useState, useEffect} from 'react';

const PASSWORD = 'mainnetpwd'

export default function PasswordGate({ children }: { children: React.ReactNode }) {
    const [input,setInput] = useState('')
    const [authenticated,setAuthenticated] = useState(false)

    useEffect(() => {
        if (localStorage.getItem("frontend_authenticated") === 'true') {
          setAuthenticated(true)
        }
    }, []);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      if (input === PASSWORD) {
        setAuthenticated(true)
        localStorage.setItem("frontend_authenticated", 'true')
      } else {
        alert('Incorrect password')
      }
    }

    if (!authenticated) {
      return (
        <form onSubmit = {handleSubmit} style={{ margin: '100px auto', maxWidth: 300}}>
          <h2>Enter Password</h2>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={{ width: "100%", padding: 8, marginBottom: 8 }}
          />
          <button type="submit" style={{ width: "100%", height: '40px', backgroundColor: '#0000ff', color: '#ffffff' }}>Enter</button>
        </form>
      )
    }
    return children
}