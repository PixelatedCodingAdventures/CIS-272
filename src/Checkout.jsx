import React, { useState } from "react";

import { api } from "./api";

const Checkout = () => {

    const [formData, setFormData] = useState({
            equipment_id: 0,
            borrower_id: 0,
            due_date: ""
        })
    
    const [message, setMessage] = useState("")

    const [formError, setFormError] = useState("")

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
            
        });
        
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("")
        
        try {
    await api("/loans/checkout", {
        method: "POST",
        body: formData
    });

    setMessage("Checked out successfully!");

    setFormData({
        equipment_id: 0,
        borrower_id: 0,
        due_date: ""
    });

} catch (error) {
    setMessage(error.message);
    console.log(error);
}
            
        //console.log(formData)
    }

    return(
        <div>
            <h2>Checkout Equipment</h2>

            <form onSubmit={handleSubmit}>
                <div>
                    <label>Equipment ID</label> - 
                    <input type="number" name="equipment_id" value={formData.equipment_id} onChange={handleChange}/>
                </div>
                <div>
                    <label>User ID of Borrower</label> - 
                    <input type="number" name="borrower_id" value={formData.borrower_id} onChange={handleChange}/>
                </div>
                <div>
                    <label>Return Date</label> - 
                    <input type="date" name="due_date" value={formData.due_date} onChange={handleChange}/>
                </div>
                <button type="submit">Checkout</button>
            </form>
            {message && <p>{message}</p>}
        </div>
    )
}

export default Checkout;