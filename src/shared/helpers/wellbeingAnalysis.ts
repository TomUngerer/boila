interface WellbeingProps {
  currentDate: Date
}

interface ThresholdData {
  min: number;
  avg: number;
  max: number;
}

export const analyzeWellbeingThresholds = (data: any[]): (ThresholdData | null)[] => {
  const stateData = Array(5).fill(null).map(() => ({ min: Infinity, max: -Infinity, total: 0, count: 0 }));

  data.forEach(entry => {
    const stateIndex = entry.state - 1;
    if (stateIndex >= 0 && stateIndex < 5) {
      stateData[stateIndex].min = Math.min(stateData[stateIndex].min, entry.units);
      stateData[stateIndex].max = Math.max(stateData[stateIndex].max, entry.units);
      stateData[stateIndex].total += entry.units;
      stateData[stateIndex].count++;
    }
  });

  return stateData.map(state => 
    state.count > 0
      ? { min: state.min, avg: state.total / state.count, max: state.max }
      : null
  );
}

// interface WellbeingEntryWeighted {
//   id: number;
//   state: number;
//   units: number;
//   timeSinceLastDrink: number; // in hours
//   foodConsumption: number; // scale of 1-5, 1 being no food, 5 being full meal
//   date: string;
// }


// const analyzeWellbeingThresholdsWeighted = (data : WellbeingEntryWeighted[]) => {
//   const today = new Date();
//   const maxDays = 90; // Consider entries from the last 90 days
//   const thresholds = [0, 0, 0, 0, 0];
//   const weights = [0, 0, 0, 0, 0];

//   data.forEach(entry => {
//     const stateIndex = entry.state - 1;
//     if (stateIndex >= 0 && stateIndex < 5) {
//       const entryDate = new Date(entry.date);
//       const daysDiff = Math.min((today.getTime() - entryDate.getTime()) / (1000 * 3600 * 24), maxDays);
//       const weight = 1 - (daysDiff / maxDays); // More recent entries have higher weight
      
//       thresholds[stateIndex] += entry.units * weight;
//       weights[stateIndex] += weight;
//     }
//   });

//   return thresholds.map((total, index) => 
//     weights[index] > 0 ? total / weights[index] : null
//   );
// }

// const predictWellbeingThresholds = (data: WellbeingEntryWeighted[]) => {
//   const X : number[][] = []; // Input features
//   const Y : number[][] = []; // Output (wellbeing state)

//   data.forEach(entry => {
//     X.push([entry.units, new Date(entry.date).getDay()]); // Use units and day of week as features
//     Y.push([entry.state]);
//   });

//   const model = new MLR(X, Y);

//   // Predict thresholds for each state
//   const thresholds = [];
//   for (let state = 1; state <= 5; state++) {
//     const prediction = model.predict([[state, new Date().getDay()]]);
//     thresholds.push(prediction[0]);
//   }

//   return thresholds;
// }


// const analyzeComplexWellbeingThresholdsWeighted = (data: WellbeingEntryWeighted[]) => {
//   const thresholds = [
//     { units: 0, timeSinceLastDrink: 0, foodConsumption: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, foodConsumption: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, foodConsumption: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, foodConsumption: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, foodConsumption: 0, count: 0 },
//   ];

//   data.forEach(entry => {
//     const stateIndex = entry.state - 1;
//     if (stateIndex >= 0 && stateIndex < 5) {
//       thresholds[stateIndex].units += entry.units;
//       thresholds[stateIndex].timeSinceLastDrink += entry.timeSinceLastDrink;
//       thresholds[stateIndex].foodConsumption += entry.foodConsumption;
//       thresholds[stateIndex].count++;
//     }
//   });

//   return thresholds.map(threshold => 
//     threshold.count > 0 ? {
//       units: threshold.units / threshold.count,
//       timeSinceLastDrink: threshold.timeSinceLastDrink / threshold.count,
//       foodConsumption: threshold.foodConsumption / threshold.count,
//     } : null
//   );
// }


// interface ComplexWellbeingEntry {
//   state: number;
//   units: number;
//   timeSinceLastDrink: number; // in hours
//   date: string;
// }

// const analyzeComplexWellbeingThresholds = (data: ComplexWellbeingEntry[]) => {
//   const thresholds = [
//     { units: 0, timeSinceLastDrink: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, count: 0 },
//     { units: 0, timeSinceLastDrink: 0, count: 0 },
//   ];

//   data.forEach(entry => {
//     const stateIndex = entry.state - 1;
//     if (stateIndex >= 0 && stateIndex < 5) {
//       thresholds[stateIndex].units += entry.units;
//       thresholds[stateIndex].timeSinceLastDrink += entry.timeSinceLastDrink;
//       thresholds[stateIndex].count++;
//     }
//   });

//   return thresholds.map(threshold => 
//     threshold.count > 0 ? {
//       units: threshold.units / threshold.count,
//       timeSinceLastDrink: threshold.timeSinceLastDrink / threshold.count,
//     } : null
//   );
// }