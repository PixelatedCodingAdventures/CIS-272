import React, {useState} from 'react';

const ActiveUserLoans = () => {
      const [loans, setLoans] = useState([])
      const [equipment, setEquipment] = useState([])
      const [message, setMessage] = useState(null)
      const [submitted, setSubmitted ] = useState(false)
      const [formData, setFormData] = useState({
                borrower_id: 0
          })
      
      const formatDate = (date) => {
          if (!date) return "N/A"
      
          return String(date).slice(0, 10)
      }
      const grabName = (id) => {
        const targetName = equipment.find(equipment => equipment.id === id)

        return targetName.name
    }
    const grabAssetTag = (id) => {
        const targetAssetTag = equipment.find(equipment => equipment.id === id)

        return targetAssetTag.asset_tag
    }
        
      
    
        const handleChange = (e) => {
            setFormData({
                ...formData,
                [e.target.name]: e.target.value
                
            });
            
        };
    
        const handleSubmit = async (e) => {
            e.preventDefault();
            const freshID = formData.borrower_id
            setSubmitted(true)
            setEquipment([])
            setLoans([])
            setMessage("Loading...")
            
            
            try {
                const API_URL = 'http://localhost:3000'
                const response1 = await fetch(`${API_URL}/loans/borrower/${freshID}`, {
                    method: "GET",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },  
                })
                const data1 = await response1.json();
                if(!response1.ok) {
                    throw new Error(data1.error || "Failed to grab data.");   
                }
                const response2 = await fetch(`${API_URL}/equipment`, {
                    method: "GET",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },  
                })
                const data2 = await response2.json();
                if(!response2.ok) {
                    throw new Error(data2.error || "Failed to grab data.");   
                }
            
              
                setEquipment(data2)
                setLoans(data1)

                 if (data1.length === 0) {
                setMessage("User does not have any active loans.")
              } else {
                setMessage(null)
              }
            
            } catch (error) { 
                console.error(error)
                setMessage(error.message)
            }
              
            
        }
  
        const sortedLoans = [...loans].sort((a, b) => {
          return b.checkout_date - a.checkout_date
        })
    
        return(
            <div>
                <h2>Active User Loans</h2>
    
                <form onSubmit={handleSubmit}>
                    <div>
                        <label>User ID</label> - 
                        <input type="number" name="borrower_id" value={formData.borrower_id} onChange={handleChange}/>
                    </div>
                    <button type="submit">Check</button>
                </form>
                <div>
                 {message ? (
                <p>{message}</p>
              ) : ( <div>
                {submitted && (
                  
                      <table
            border="1"
            cellPadding="10"
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginBottom: "30px",
            }}
          >
            <thead>
              <tr>
                <th>ID</th>
                <th>Equipment ID</th>
                <th>Name</th>
                <th>Asset Tag</th>
                <th>Checkout Date</th>
                <th>Due Date</th>
               
              </tr>
            </thead>
            <tbody>
              
              {sortedLoans.map((item) => (
                  <tr>
                      <td>{item.id}</td>
                      <td>{item.equipment_id}</td>
                      <td>{grabName(item.equipment_id)}</td>
                    <td>{grabAssetTag(item.equipment_id)}</td>
                      <td>{formatDate(item.checkout_date)}</td>
                      <td>{formatDate(item.due_date)}</td>
                      
                  </tr>
              ))}
            </tbody>
            
          </table>
          )}
                  </div>
                )}
                </div>
                
            </div>
              
        )
};

export default ActiveUserLoans;
