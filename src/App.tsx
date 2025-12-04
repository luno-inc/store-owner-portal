import { useState } from 'react'
import StoreInfoForm from './components/StoreInfoForm'

function App() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-[960px] mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
          店舗情報入力
        </h1>
        <StoreInfoForm />
      </div>
    </div>
  )
}

export default App

