import { useState, useEffect } from 'react'
import { useLocationHappyHours, useLocationOpeningHours } from './location_hours'

interface TimeRange {
  open_time: string
  close_time: string
  days: number[]
}

const getCurrentDayAndTime = () => {
  const now = new Date()
  return {
    day: now.getDay() || 7, // Sunday is 0, we want it to be 7
    time: now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }
}

const isTimeInRange = (time: string, range: TimeRange, day: number) => {
  if (!range.days.includes(day)) return false

  const currentTime = new Date(`1970-01-01T${time}`)
  const openTime = new Date(`1970-01-01T${range.open_time}`)
  let closeTime = new Date(`1970-01-01T${range.close_time}`)

  // If close time is before open time, it means it closes after midnight
  if (closeTime < openTime) {
    closeTime.setDate(closeTime.getDate() + 1)
  }

  return currentTime >= openTime && currentTime < closeTime
}

const getNextTimeRange = (ranges: TimeRange[], currentDay: number, currentTime: string): { nextRange: TimeRange | null, timeDiff: number } => {
  const currentDate = new Date(`1970-01-01T${currentTime}`)
  let nextRange: TimeRange | null = null
  let minTimeDiff = Infinity

  ranges.forEach(range => {
    range.days.forEach(day => {
      const dayDiff = (day >= currentDay ? day - currentDay : day + 7 - currentDay)
      const openTime = new Date(`1970-01-01T${range.open_time}`)
      let timeDiff = openTime.getTime() - currentDate.getTime() + dayDiff * 24 * 60 * 60 * 1000

      if (timeDiff < 0) {
        timeDiff += 7 * 24 * 60 * 60 * 1000 // Add a week if the time is in the past
      }

      if (timeDiff < minTimeDiff) {
        minTimeDiff = timeDiff
        nextRange = range
      }
    })
  })

  return { nextRange, timeDiff: minTimeDiff }
}

const useLocationIsOpen = (id: number) => {
  const { data: openingHours, isLoading, error } = useLocationOpeningHours(id)
  const [isOpen, setIsOpen] = useState(false)
  const [closingSoon, setClosingSoon] = useState(false)
  const [openingSoon, setOpeningSoon] = useState(false)

  useEffect(() => {
    if (openingHours) {
      const checkOpenStatus = () => {
        const { day, time } = getCurrentDayAndTime()
        const isCurrentlyOpen = openingHours.some(range => isTimeInRange(time, range, day))
        setIsOpen(isCurrentlyOpen)

        if (isCurrentlyOpen) {
          const currentRange = openingHours.find(range => isTimeInRange(time, range, day))
          if (currentRange) {
            const closeTime = new Date(`1970-01-01T${currentRange.close_time}`)
            const currentTime = new Date(`1970-01-01T${time}`)
            if (closeTime < currentTime) closeTime.setDate(closeTime.getDate() + 1)
            const timeDiff = closeTime.getTime() - currentTime.getTime()
            setClosingSoon(timeDiff <= 30 * 60 * 1000) // 30 minutes or less
          }
          setOpeningSoon(false)
        } else {
          setClosingSoon(false)
          const { nextRange, timeDiff } = getNextTimeRange(openingHours, day, time)
          if (nextRange) {
            setOpeningSoon(timeDiff <= 30 * 60 * 1000) // opens in 30 minutes or less
          } else {
            setOpeningSoon(false)
          }
        }
      }

      checkOpenStatus()
      const interval = setInterval(checkOpenStatus, 60000) // Check every minute
      return () => clearInterval(interval)
    }
  }, [openingHours])

  return { isOpen, closingSoon, openingSoon, isLoading, error }
}

const useLocationIsHappy = (id: number) => {
  const { data: happyHours, isLoading, error } = useLocationHappyHours(id)
  const [isHappyHour, setIsHappyHour] = useState(false)
  const [happyHourEndingSoon, setHappyHourEndingSoon] = useState(false)
  const [happyHourStartingSoon, setHappyHourStartingSoon] = useState(false)

  useEffect(() => {
    if (happyHours) {
      const checkHappyHourStatus = () => {
        const { day, time } = getCurrentDayAndTime()
        const currentHappyHour = happyHours.find(range => isTimeInRange(time, range, day))
        
        if (currentHappyHour) {
          setIsHappyHour(true)
          const closeTime = new Date(`1970-01-01T${currentHappyHour.close_time}`)
          const currentTime = new Date(`1970-01-01T${time}`)
          if (closeTime < currentTime) closeTime.setDate(closeTime.getDate() + 1)
          const timeDiff = closeTime.getTime() - currentTime.getTime()
          setHappyHourEndingSoon(timeDiff <= 30 * 60 * 1000) // 30 minutes or less
          setHappyHourStartingSoon(false)
        } else {
          setIsHappyHour(false)
          setHappyHourEndingSoon(false)
          const { nextRange, timeDiff } = getNextTimeRange(happyHours, day, time)
          if (nextRange) {
            setHappyHourStartingSoon(timeDiff <= 30 * 60 * 1000) // 30 minutes or less
          } else {
            setHappyHourStartingSoon(false)
          }
        }
      }

      checkHappyHourStatus()
      const interval = setInterval(checkHappyHourStatus, 60000) // Check every minute
      return () => clearInterval(interval)
    }
  }, [happyHours])

  return { isHappyHour, happyHourEndingSoon, happyHourStartingSoon, isLoading, error }
}

const useLocationStatus = (id: number) => {
  const { isOpen, closingSoon, openingSoon, isLoading: isLoadingOpen, error: errorOpen } = useLocationIsOpen(id)
  const { isHappyHour, happyHourEndingSoon, happyHourStartingSoon, isLoading: isLoadingHappy, error: errorHappy } = useLocationIsHappy(id)

  return {
    isOpen,
    closingSoon,
    openingSoon,
    isHappyHour,
    happyHourEndingSoon,
    happyHourStartingSoon,
    isLoading: isLoadingOpen || isLoadingHappy,
    error: errorOpen || errorHappy
  }
}

export { useLocationIsOpen, useLocationIsHappy, useLocationStatus }