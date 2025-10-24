import { useDeployFee, useGameCreation } from '../hooks/useGames';
import { useState } from 'react';

export default function CreateGameForm() {
    const { createGame, isCreating, isCreated, error } = useGameCreation();
    const [tokenName, setTokenName] = useState('');
    const [tokenSymbol, setTokenSymbol] = useState('');
    const deployFee = useDeployFee();
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await createGame(tokenName, tokenSymbol, deployFee);
            setTokenName('');
            setTokenSymbol('');
        } catch (err) {
            console.error('Failed to create game:', err);
        }
    };

    if (isCreated) {
        return (
            <div className="p-4 bg-green-100 text-green-700 rounded-md">
                Game created successfully!
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="tokenName" className="block text-sm font-medium text-gray-700">
                    Token Name
                </label>
                <input
                    type="text"
                    id="tokenName"
                    value={tokenName}
                    onChange={(e) => setTokenName(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    required
                />
            </div>
            <div>
                <label htmlFor="tokenSymbol" className="block text-sm font-medium text-gray-700">
                    Token Symbol
                </label>
                <input
                    type="text"
                    id="tokenSymbol"
                    value={tokenSymbol}
                    onChange={(e) => setTokenSymbol(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    required
                />
            </div>
            {error && (
                <div className="p-4 bg-red-100 text-red-700 rounded-md">
                    {error}
                </div>
            )}
            <button
                type="submit"
                disabled={isCreating}
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
                {isCreating ? 'Creating...' : 'Create Game'}
            </button>
        </form>
    );
} 