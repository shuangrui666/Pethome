'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { getAdoptablePets } from '../../src/api/pet'

interface AdoptablePet {
  _id: string
  name: string
  species: 'dog' | 'cat' | 'other'
  breed: string
  age: number
  gender: 'male' | 'female'
  images: string[]
  description: string
  location: {
    type: 'Point'
    coordinates: [number, number]
    address: string
  }
  ownerId: string | { _id: string; username: string; avatar?: string }
  isAdoptable: boolean
  createdAt: string
  updatedAt: string
}

export default function AdoptionPage() {
  const [pets, setPets] = useState<AdoptablePet[]>([])
  const [loading, setLoading] = useState(true)
  const [speciesFilter, setSpeciesFilter] = useState<string>('all')

  useEffect(() => {
    loadPets()
  }, [])

  const loadPets = async () => {
    try {
      setLoading(true)
      const response = await getAdoptablePets()
      setPets(response.data || [])
    } catch (error) {
      console.error('加载可领养宠物失败:', error)
      setPets([])
    } finally {
      setLoading(false)
    }
  }

  const getSpeciesLabel = (species: string) => {
    const labels: any = {
      dog: '狗狗',
      cat: '猫咪',
      other: '其他',
    }
    return labels[species] || species
  }

  const getSpeciesBadgeClass = (species: string) => {
    const classes: any = {
      dog: 'bg-primary',
      cat: 'bg-info',
      other: 'bg-secondary',
    }
    return classes[species] || 'bg-secondary'
  }

  const filteredPets = speciesFilter === 'all'
    ? pets
    : pets.filter(pet => pet.species === speciesFilter)

  return (
    <div className="container py-5">
      <div className="row mb-4">
        <div className="col-12">
          <h1 className="display-5 mb-3">🏠 宠物领养</h1>
          <p className="lead text-muted">
            帮助流浪宠物找到温暖的家，您的爱心将改变它们的一生
          </p>
        </div>
      </div>

      <div className="row mb-4">
        <div className="col-md-6">
          <div className="btn-group" role="group">
            <button
              className={`btn ${speciesFilter === 'all' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setSpeciesFilter('all')}
            >
              全部
            </button>
            <button
              className={`btn ${speciesFilter === 'dog' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setSpeciesFilter('dog')}
            >
              狗狗
            </button>
            <button
              className={`btn ${speciesFilter === 'cat' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setSpeciesFilter('cat')}
            >
              猫咪
            </button>
            <button
              className={`btn ${speciesFilter === 'other' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setSpeciesFilter('other')}
            >
              其他
            </button>
          </div>
        </div>
        <div className="col-md-6 text-md-end mt-3 mt-md-0">
          <Link href="/adoption/create" className="btn btn-success">
            🐾 申请领养
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">加载中...</span>
          </div>
        </div>
      ) : filteredPets.length === 0 ? (
        <div className="text-center py-5">
          <h3>暂无可领养的宠物</h3>
          <p className="text-muted">请稍后再来查看，或联系我们了解更多领养信息</p>
          <Link href="/adoption/create" className="btn btn-primary">
            申请领养
          </Link>
        </div>
      ) : (
        <div className="row">
          {filteredPets.map((pet) => (
            <div key={pet._id} className="col-md-6 col-lg-4 mb-4">
              <div className="card h-100 shadow-sm">
                {pet.images?.[0] && (
                  <img
                    src={pet.images[0]}
                    className="card-img-top"
                    alt={pet.name}
                    style={{ height: '200px', objectFit: 'cover' }}
                  />
                )}
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="card-title mb-0">{pet.name}</h5>
                    <span className={`badge ${getSpeciesBadgeClass(pet.species)}`}>
                      {getSpeciesLabel(pet.species)}
                    </span>
                  </div>
                  <p className="text-muted mb-2">
                    <small>
                      {pet.breed} • {pet.gender === 'male' ? '公' : '母'} •
                      {pet.age}岁
                    </small>
                  </p>
                  <p className="card-text">
                    {pet.description?.substring(0, 100)}...
                  </p>
                  <div className="mb-2">
                    <small className="text-muted">
                      📅 发布时间：{new Date(pet.createdAt).toLocaleDateString('zh-CN')}
                    </small>
                  </div>
                </div>
                <div className="card-footer bg-transparent">
                  <Link
                    href="/adoption/create"
                    className="btn btn-outline-primary w-100"
                  >
                    申请领养
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}