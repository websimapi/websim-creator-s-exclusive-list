import React from 'react';
import * as ReactDOM from 'react-dom/client';
import { config } from './config.js';

const room = new WebsimSocket();

function App() {
    const [items, setItems] = React.useState([]);
    const [newItem, setNewItem] = React.useState('');
    const [isCreator, setIsCreator] = React.useState(false);
    const [creatorUsername, setCreatorUsername] = React.useState('');
    const [loading, setLoading] = React.useState(true);

    // Get the items using React's useSyncExternalStore
    const listItems = React.useSyncExternalStore(
        room.collection('list_item').subscribe,
        room.collection('list_item').getList
    );

    React.useEffect(() => {
        // Check if current user is the creator
        async function checkCreator() {
            try {
                const creator = await window.websim.getCreatedBy();
                const currentUser = await room.getUser();
                
                setCreatorUsername(creator.username);
                setIsCreator(currentUser.username === creator.username);
                setLoading(false);
            } catch (error) {
                console.error("Error checking creator status:", error);
                setLoading(false);
            }
        }
        
        checkCreator();
    }, []);

    React.useEffect(() => {
        // Sort the items by creation date (oldest first)
        if (listItems) {
            const sortedItems = [...listItems].sort((a, b) => 
                new Date(a.created_at) - new Date(b.created_at)
            );
            setItems(sortedItems);
        }
    }, [listItems]);

    const handleAddItem = async (e) => {
        e.preventDefault();
        if (!newItem.trim() || !isCreator) return;
        
        try {
            await room.collection('list_item').create({
                content: newItem.trim()
            });
            setNewItem('');
        } catch (error) {
            console.error("Error adding item:", error);
        }
    };

    const handleDeleteItem = async (id) => {
        if (!isCreator) return;
        
        try {
            await room.collection('list_item').delete(id);
        } catch (error) {
            console.error("Error deleting item:", error);
        }
    };

    if (loading) {
        return <div className="container loading">Loading...</div>;
    }

    return (
        <div className="container">
            <h1>{config.title}</h1>
            
            {isCreator ? (
                <div className="creator-message">{config.creatorMessage}</div>
            ) : (
                <div className="creator-message">{config.creatorOnlyMessage} This list is managed by {creatorUsername}.</div>
            )}
            
            <div className="list-container">
                {items.length === 0 ? (
                    <div className="empty-list">{config.emptyListMessage}</div>
                ) : (
                    items.map(item => (
                        <div key={item.id} className="list-item">
                            <div className="item-content">{item.content}</div>
                            {isCreator && (
                                <button 
                                    className="delete" 
                                    onClick={() => handleDeleteItem(item.id)}
                                >
                                    {config.deleteButtonText}
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
            
            {isCreator && (
                <form onSubmit={handleAddItem} className="add-item-form">
                    <input
                        type="text"
                        value={newItem}
                        onChange={(e) => setNewItem(e.target.value)}
                        placeholder={config.addItemPlaceholder}
                    />
                    <button type="submit">{config.addButtonText}</button>
                </form>
            )}
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App, null));